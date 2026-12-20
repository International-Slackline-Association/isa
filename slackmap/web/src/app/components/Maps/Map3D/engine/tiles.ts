import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  DoubleSide,
  Frustum,
  Group,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  SRGBColorSpace,
  Texture,
} from 'three';

import { Frame } from './frame';
import { C } from './geo';
import { Imagery, ImagerySourceId, loadImagery } from './imagery';

export type Quality = 'hd' | 'light';

export type TileSettings = {
  seg: number;
  splitPx: number;
  cap: number;
  keep: number;
  concurrent: number;
  maxZoom: number;
  pixelRatio: number;
};

// Light: about 7 m terrain and 3 m photos, 1× pixels, a third of the tiles.
export const tileSettings = (quality: Quality, phone: boolean): TileSettings =>
  quality === 'light'
    ? { seg: 32, splitPx: 480, cap: 90, keep: 180, concurrent: 10, maxZoom: 15, pixelRatio: 1 }
    : {
        seg: phone ? 48 : 64,
        splitPx: 320,
        cap: phone ? 110 : 240,
        keep: phone ? 220 : 480,
        concurrent: phone ? 10 : 16,
        maxZoom: 19,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      };

const ROOT_ZOOM = 7;
const FAILED_RETRY_MS = 5000;
const STALLED_MS = 15000;

class TileNode {
  readonly key: string;
  readonly size: number;
  readonly cx: number;
  readonly cy: number;
  state: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  min: number | null = null;
  max: number | null = null;
  used = 0;
  wanted = 0;
  shown = 0;
  job = 0;
  retryAt = 0;
  cancel: (() => void) | null = null;
  mesh: Mesh | null = null;
  pos: Float32Array | null = null;
  tz = 0;
  terminal = false;
  source: ImagerySourceId | null = null;

  constructor(
    readonly z: number,
    readonly x: number,
    readonly y: number,
  ) {
    this.key = `${z}/${x}/${y}`;
    this.size = C / 2 ** z;
    this.cx = (x + 0.5) * this.size;
    this.cy = (y + 0.5) * this.size;
  }
}

export type ShaderUniforms = {
  contoursOn: { value: number };
  level: { value: number };
  levelOn: { value: number };
  photosOn: { value: number };
};

// The level band marks the ground at one height, for placing an anchor level with another.
const withShading = (mat: MeshLambertMaterial, u: ShaderUniforms) => {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uContours = u.contoursOn;
    sh.uniforms.uLevel = u.level;
    sh.uniforms.uLevelOn = u.levelOn;
    sh.uniforms.uPhotos = u.photosOn;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvH = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vH;\nuniform float uContours;\nuniform float uLevel;\nuniform float uLevelOn;\nuniform float uPhotos;\n' +
          'float cline(float f) { float w = fwidth(f); return (1.0 - smoothstep(0.0, w * 1.5, abs(fract(f - 0.5) - 0.5))) * (1.0 - smoothstep(0.03, 0.12, w)); }',
      )
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n' +
          'diffuseColor.rgb = mix(vec3(0.79, 0.76, 0.67), diffuseColor.rgb, uPhotos);\n' +
          'float cMinor = cline(vH / 10.0) * 0.12, cMajor = cline(vH / 50.0) * 0.38;\n' +
          'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), max(cMinor, cMajor) * uContours);\n' +
          'float band = (1.0 - smoothstep(0.6, 1.2, abs(vH - uLevel) / max(1.0, fwidth(vH) * 1.5))) * uLevelOn;\n' +
          'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.23, 0.65, 0.43), band * 0.75);',
      );
  };
  mat.customProgramCacheKey = () => 'slackmap-terrain';
  return mat;
};

type WorkerReply = {
  id: number;
  ok: boolean;
  err?: string;
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
  min: number;
  max: number;
  tz: number;
  terminal: boolean;
};

export class TerrainTiles {
  readonly group = new Group();
  private nodes = new Map<string, TileNode>();
  private worker: Worker;
  private pending = new Map<number, { res: (r: WorkerReply) => void; rej: (e: Error) => void }>();
  private jobSeq = 0;
  private loading = 0;
  private readyCount = 0;
  private failuresInARow = 0;
  private firstLoadAt = 0;
  private frameNo = 0;
  private thrScale = 1;
  private shownPrev: TileNode[] = [];
  private index: Uint16Array;
  private fallbackMat: MeshLambertMaterial;
  private frustum = new Frustum();
  private box = new Box3();
  private pm = new Matrix4();
  private wantList: [TileNode, number][] = [];
  rendered: TileNode[] = [];
  // The node zoom and the terrain tile zoom groundAt last read from.
  lastGroundZoom = 0;
  lastTerrainZoom = 0;

  constructor(
    private frame: Frame,
    private settings: TileSettings,
    baseUrl: string,
    private uniforms: ShaderUniforms,
    private anisotropy: number,
    private onLoaded: () => void,
  ) {
    this.group.matrixAutoUpdate = true;
    this.worker = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' });
    this.worker.postMessage({ type: 'init', baseUrl });
    this.worker.onmessage = ({ data }) => {
      const p = this.pending.get(data.id);
      if (!p) return;
      this.pending.delete(data.id);
      if (data.ok) p.res(data);
      else p.rej(new Error(data.err));
    };
    const seg = settings.seg;
    const n1 = seg + 1;
    const idx: number[] = [];
    for (let j = 0; j < seg; j++) {
      for (let i = 0; i < seg; i++) {
        const a = j * n1 + i;
        const b = a + 1;
        const c = a + n1;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const edges = [(k: number) => k, (k: number) => seg * n1 + k, (k: number) => k * n1, (k: number) => k * n1 + seg];
    edges.forEach((e, ei) => {
      for (let k = 0; k < seg; k++) {
        const a = e(k);
        const b = e(k + 1);
        const sa = n1 * n1 + ei * n1 + k;
        const sb = sa + 1;
        idx.push(a, sa, b, b, sa, sb);
      }
    });
    this.index = new Uint16Array(idx);
    this.fallbackMat = withShading(new MeshLambertMaterial({ color: 0xc9c1aa, side: DoubleSide }), uniforms);
    this.onOriginChanged();
  }

  get loadingCount() {
    return this.loading;
  }

  // Nothing has loaded, and the first tiles keep failing or never answer.
  get unavailable() {
    return this.readyCount === 0 && (this.failuresInARow >= 3 || (this.firstLoadAt > 0 && performance.now() - this.firstLoadAt > STALLED_MS));
  }

  onOriginChanged() {
    const { K, OX, OY } = this.frame;
    this.group.scale.set(K, 1, K);
    for (const n of this.nodes.values()) if (n.mesh) n.mesh.position.set(n.cx - OX, 0, n.cy - OY);
  }

  private getNode(z: number, x: number, y: number) {
    const k = `${z}/${x}/${y}`;
    let n = this.nodes.get(k);
    if (!n) this.nodes.set(k, (n = new TileNode(z, x, y)));
    return n;
  }

  private startLoad(n: TileNode) {
    if (!this.firstLoadAt) this.firstLoadAt = performance.now();
    n.state = 'loading';
    this.loading++;
    const id = ++this.jobSeq;
    n.job = id;
    const terr = new Promise<WorkerReply>((res, rej) => this.pending.set(id, { res, rej }));
    this.worker.postMessage({ type: 'tile', id, z: n.z, x: n.x, y: n.y, seg: this.settings.seg });
    const img = loadImagery(n.z, n.x, n.y);
    n.cancel = () => {
      this.worker.postMessage({ type: 'cancel', id });
      this.pending.delete(id);
      img.release();
      n.job = 0;
      n.state = 'idle';
      n.cancel = null;
      this.loading--;
    };
    Promise.all([terr, img.p.catch(() => null)])
      .then(([t, im]) => {
        if (n.job !== id) return;
        this.loading--;
        n.job = 0;
        n.cancel = null;
        this.failuresInARow = 0;
        this.build(n, t, im);
        this.onLoaded();
      })
      .catch((error) => {
        if (n.job !== id) return;
        console.warn('Terrain tile failed', n.key, error);
        this.loading--;
        n.job = 0;
        n.cancel = null;
        n.state = 'failed';
        this.failuresInARow++;
        n.retryAt = performance.now() + FAILED_RETRY_MS;
      });
  }

  private build(n: TileNode, t: WorkerReply, im: Imagery | null) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(t.pos, 3));
    g.setAttribute('normal', new BufferAttribute(t.nor, 3));
    g.setAttribute('uv', new BufferAttribute(t.uv, 2));
    g.setIndex(new BufferAttribute(this.index, 1));
    let mat = this.fallbackMat;
    if (im) {
      const tex = new Texture(im.bmp);
      tex.flipY = false;
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = this.anisotropy;
      tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
      if (im.dz) {
        const m = 2 ** im.dz;
        tex.repeat.set(1 / m, 1 / m);
        tex.offset.set((n.x % m) / m, (n.y % m) / m);
      }
      tex.needsUpdate = true;
      mat = withShading(new MeshLambertMaterial({ map: tex, side: DoubleSide }), this.uniforms);
    }
    const mesh = new Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.position.set(n.cx - this.frame.OX, 0, n.cy - this.frame.OY);
    this.group.add(mesh);
    Object.assign(n, { mesh, pos: t.pos, min: t.min, max: t.max, tz: t.tz, terminal: t.terminal, state: 'ready', source: im?.source ?? null });
    this.readyCount++;
  }

  private evict(n: TileNode) {
    const mesh = n.mesh!;
    this.group.remove(mesh);
    mesh.geometry.dispose();
    if (mesh.material !== this.fallbackMat) {
      const m = mesh.material as MeshLambertMaterial;
      m.map?.dispose();
      m.dispose();
    }
    n.mesh = null;
    n.pos = null;
    n.state = 'idle';
    this.readyCount--;
  }

  private setBox(n: TileNode, lo: number, hi: number) {
    const h = n.size / 2;
    const { OX, OY, K } = this.frame;
    this.box.min.set((n.cx - h - OX) * K, lo, (n.cy - h - OY) * K);
    this.box.max.set((n.cx + h - OX) * K, hi, (n.cy + h - OY) * K);
  }

  // Distance to the camera, or -1 when culled.
  private cull(n: TileNode, lo: number, hi: number, camera: PerspectiveCamera, viewDist: number) {
    this.setBox(n, lo, hi);
    const d = this.box.distanceToPoint(camera.position);
    if (d > viewDist || !this.frustum.intersectsBox(this.box)) return -1;
    return d;
  }

  private want(n: TileNode, d: number) {
    n.wanted = this.frameNo;
    if (n.state === 'idle' || (n.state === 'failed' && performance.now() > n.retryAt)) {
      // Coarse tiles first, then the nearest.
      this.wantList.push([n, n.z * 1e7 + d]);
    }
  }

  // Refine a node only once all its visible children are ready, so the parent stays shown meanwhile.
  private visit(n: TileNode, lo: number, hi: number, camera: PerspectiveCamera, viewDist: number, focal: number) {
    n.used = this.frameNo;
    const d = this.cull(n, n.min ?? lo, n.max ?? hi, camera, viewDist);
    if (d < 0) return;
    if (n.state !== 'ready') {
      this.want(n, d);
      return;
    }
    const split =
      n.z < this.settings.maxZoom &&
      !n.terminal &&
      (n.size * this.frame.K * focal) / Math.max(d, 1) > this.settings.splitPx * this.thrScale;
    if (split) {
      const kids: TileNode[] = [];
      let ok = true;
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const c = this.getNode(n.z + 1, n.x * 2 + i, n.y * 2 + j);
          c.used = this.frameNo;
          const cd = this.cull(c, c.min ?? n.min!, c.max ?? n.max!, camera, viewDist);
          if (cd < 0) continue;
          kids.push(c);
          if (c.state !== 'ready') {
            ok = false;
            this.want(c, cd);
          }
        }
      }
      if (ok) {
        for (const c of kids) this.visit(c, n.min!, n.max!, camera, viewDist, focal);
        return;
      }
    }
    this.rendered.push(n);
  }

  select(camera: PerspectiveCamera, viewDist: number, focal: number) {
    this.frameNo++;
    this.rendered = [];
    this.wantList = [];
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const [gx, gy] = this.frame.toGlobal(camera.position);
    const M = 2 ** ROOT_ZOOM;
    const s = C / M;
    const rx = Math.floor(gx / s);
    const ry = Math.floor(gy / s);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const y = ry + dy;
        if (y < 0 || y >= M) continue;
        this.visit(this.getNode(ROOT_ZOOM, (rx + dx + M) % M, y), -500, 4800, camera, viewDist, focal);
      }
    }
    for (const n of this.rendered) {
      n.shown = this.frameNo;
      n.mesh!.visible = true;
    }
    for (const n of this.shownPrev) if (n.shown !== this.frameNo && n.mesh) n.mesh.visible = false;
    this.shownPrev = this.rendered;
    // Loads no longer wanted are cancelled after a short grace, so a passing glance does not thrash.
    for (const n of this.nodes.values()) if (n.state === 'loading' && this.frameNo - n.wanted > 10) n.cancel?.();
    this.wantList.sort((a, b) => a[1] - b[1]);
    for (const [n] of this.wantList) {
      if (this.loading >= this.settings.concurrent) break;
      if (n.state !== 'loading') this.startLoad(n);
    }
    if (this.readyCount > this.settings.keep) {
      const old = [...this.nodes.values()].filter((n) => n.state === 'ready' && n.used < this.frameNo).sort((a, b) => a.used - b.used);
      for (const n of old) {
        if (this.readyCount <= this.settings.keep) break;
        this.evict(n);
      }
    }
    if (this.frameNo % 120 === 0) {
      for (const [k, n] of this.nodes) {
        if (n.state !== 'ready' && n.state !== 'loading' && this.frameNo - n.used > 300) this.nodes.delete(k);
      }
    }
    // Over the tile budget, coarsen; relax back slowly.
    if (this.rendered.length > this.settings.cap) this.thrScale *= 1.06;
    else if (this.rendered.length < this.settings.cap * 0.75 && this.thrScale > 1) this.thrScale = Math.max(1, this.thrScale / 1.02);
  }

  sourcesShown() {
    const set = new Set<ImagerySourceId>();
    for (const n of this.rendered) if (n.source) set.add(n.source);
    return set;
  }

  // Height of the finest ready terrain at a local point, or null where none has loaded.
  groundAt(lx: number, lz: number): number | null {
    const { OX, OY, K } = this.frame;
    const gx = OX + lx / K;
    const gy = OY + lz / K;
    const seg = this.settings.seg;
    const n1 = seg + 1;
    for (let z = this.settings.maxZoom; z >= ROOT_ZOOM; z--) {
      const s = C / 2 ** z;
      const n = this.nodes.get(`${z}/${Math.floor(gx / s)}/${Math.floor(gy / s)}`);
      if (!n || n.state !== 'ready' || !n.pos) continue;
      const u = (gx / s - n.x) * seg;
      const v = (gy / s - n.y) * seg;
      const i = Math.min(seg - 1, Math.max(0, Math.floor(u)));
      const j = Math.min(seg - 1, Math.max(0, Math.floor(v)));
      const fu = u - i;
      const fv = v - j;
      const p = n.pos;
      const k = j * n1 + i;
      this.lastGroundZoom = z;
      this.lastTerrainZoom = n.tz;
      return (
        p[k * 3 + 1] * (1 - fu) * (1 - fv) +
        p[(k + 1) * 3 + 1] * fu * (1 - fv) +
        p[(k + n1) * 3 + 1] * (1 - fu) * fv +
        p[(k + n1 + 1) * 3 + 1] * fu * fv
      );
    }
    return null;
  }

  dispose() {
    for (const n of this.nodes.values()) {
      if (n.state === 'loading') n.cancel?.();
      if (n.mesh) this.evict(n);
    }
    this.nodes.clear();
    this.fallbackMat.dispose();
    this.worker.terminate();
  }
}
