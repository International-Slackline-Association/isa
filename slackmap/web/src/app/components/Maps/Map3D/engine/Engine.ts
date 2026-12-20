import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Euler,
  Fog,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

import type { Position } from 'geojson';

import type { Draft, DraftFeature, DraftPreview } from '../../Draw/draft';
import { Camera3D, FOV_DEGREES } from '../mode';
import { DrawLayer } from './draw';
import { FeatureData, FeatureFilter, FeatureLayer, PickedFeature } from './features';
import { Frame } from './frame';
import { gx2lon, gy2lat, lat2gy, lon2gx, MAX_LAT, C } from './geo';
import { ImagerySourceId } from './imagery';
import { Quality, TerrainTiles, tileSettings } from './tiles';

export type EngineStatus = {
  loading: boolean;
  // Ground metres per pixel of the terrain at the centre of the view, when it is coarse.
  coarse?: number;
  sources: ImagerySourceId[];
  shown: boolean;
  // No terrain could be loaded at all: the origin is down or blocked.
  failed: boolean;
};

export type EngineEvents = {
  onCameraIdle: (camera: Camera3D) => void;
  onPick: (feature?: PickedFeature) => void;
  onStatus: (status: EngineStatus) => void;
  onSlow: () => void;
  onDraftPlace?: (p: Position) => void;
  onDraftVertex?: (f: number, v: number) => void;
  onDraftChange?: (features: DraftFeature[], final: boolean, select?: { f: number; v: number }) => void;
  onDraftPreview?: (preview?: DraftPreview) => void;
};

export type EngineOptions = {
  quality: Quality;
  contours: boolean;
  phone: boolean;
  camera: Camera3D;
  terrainBaseUrl: string;
};

type Gesture =
  | { type: 'pan'; h: number | null; grab: Vector3 | null; x: number; y: number }
  | { type: 'rotate'; pivot: Vector3; x: number; y: number }
  | { type: 'two'; pivot: Vector3; dist: number; ang: number; my: number }
  | { type: 'vertex'; f: number; v: number; moved: boolean; grabY: number };

type Pose = { gx: number; gy: number; h: number; yaw: number; pitch: number };

const UP = new Vector3(0, 1, 0);
const PITCH_MIN = MathUtils.degToRad(-89);
const PITCH_MAX = MathUtils.degToRad(-2);
// Near the horizon the ground point under the finger is badly conditioned, so beyond this many camera
// heights the pan moves at a speed set by the height instead.
const GRAB_MAX = 8;
const RECENTRE_M = 5000;
const IDLE_MS = 400;
const CLICK_PX = 5;
const SLOW_FRAME_MS = 45;
const COARSE_TERRAIN_ZOOM = 13;
const MIN_CLEARANCE_M = 15;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const wrapAngle = (a: number) => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

export class Engine {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV_DEGREES, 1, 1, 100000);
  private frame = new Frame();
  private tiles: TerrainTiles;
  private features: FeatureLayer;
  private draw: DrawLayer;
  private labelRoot: HTMLDivElement;
  private uniforms = { contoursOn: { value: 0 }, level: { value: 0 }, levelOn: { value: 0 }, photosOn: { value: 1 } };
  private width = 1;
  private height = 1;
  private padding = { right: 0, bottom: 0 };
  private yaw = 0;
  private pitch = MathUtils.degToRad(-40);
  private viewDist = 40000;
  private focal = 800;
  private raf = 0;
  private dirty = true;
  private disposed = false;
  private gesture: Gesture | null = null;
  private ptrs = new Map<number, { x: number; y: number }>();
  private down?: { x: number; y: number; t: number };
  private fly: { a: Pose; b: Pose; t0: number; ms: number } | null = null;
  // Turning around the ground point in view, as the tilt into and out of 3D.
  private orbit: { gx: number; gy: number; h: number; dist: number; a: { yaw: number; pitch: number }; b: { yaw: number; pitch: number }; t0: number; ms: number; done: () => void } | null = null;
  // Until the user moves, the camera follows the ground under its target as finer terrain arrives.
  private settle: { gx: number; gy: number; h: number } | null = null;
  private lastGood = { pos: new Vector3(), yaw: 0, pitch: 0 };
  private lastSig = '';
  private lastMoveAt = 0;
  private idleSent = true;
  private lastFeatureUpdate = 0;
  private lastStatus = '';
  private slowSince = 0;
  private slowReported = false;
  private lastFrameAt = 0;
  // Phones place at the screen centre: a selected point follows the map moving under it.
  private crosshair = false;
  private followed = false;
  private lastPreview = '';
  private hoverQueued = false;
  private hoverAt?: { x: number; y: number };
  private rc = new Raycaster();
  private ndc = new Vector2();
  private resizeObserver: ResizeObserver;
  private quality: Quality;

  constructor(
    private container: HTMLElement,
    opts: EngineOptions,
    private events: EngineEvents,
  ) {
    this.quality = opts.quality;
    const settings = tileSettings(opts.quality, opts.phone);
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(settings.pixelRatio);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.outputColorSpace = SRGBColorSpace;
    const canvas = this.renderer.domElement;
    // The CSS size stays the container's; only the drawing buffer follows the pixel ratio.
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '3D map. Drag to move, right-drag or ctrl-drag to turn, scroll to zoom, arrow keys to move.');
    container.appendChild(canvas);
    this.labelRoot = document.createElement('div');
    this.labelRoot.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
    container.appendChild(this.labelRoot);

    this.camera.rotation.order = 'YXZ';
    this.scene.fog = new Fog(0xdfe8f0, 10000, 40000);
    this.scene.add(new HemisphereLight(0xffffff, 0x8a7d6a, 2.6));
    const sun = new DirectionalLight(0xfff4e0, 1.1);
    sun.position.setFromSphericalCoords(1, MathUtils.degToRad(50), MathUtils.degToRad(200));
    this.scene.add(sun);
    this.uniforms.contoursOn.value = opts.contours ? 1 : 0;

    const anisotropy = Math.min(opts.phone ? 4 : 8, this.renderer.capabilities.getMaxAnisotropy());
    this.tiles = new TerrainTiles(this.frame, settings, opts.terrainBaseUrl, this.uniforms, anisotropy, () => {
      this.dirty = true;
    });
    this.scene.add(this.tiles.group);
    const ground = (lx: number, lz: number) => this.tiles.groundAt(lx, lz);
    this.features = new FeatureLayer(this.frame, { ground, zoom: () => this.tiles.lastGroundZoom }, this.labelRoot, (f) => this.events.onPick(f));
    this.scene.add(this.features.group);
    this.draw = new DrawLayer(this.frame, ground, () => this.tiles.lastGroundZoom, container);
    this.scene.add(this.draw.group);
    this.crosshair = opts.phone;

    this.setCamera(opts.camera, true);
    this.bindInput(canvas);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  setFeatures(data: FeatureData) {
    this.features.setData(data);
    this.lastFeatureUpdate = 0;
    this.dirty = true;
  }

  setFilter(filter: FeatureFilter) {
    this.features.setFilter(filter);
    this.lastFeatureUpdate = 0;
    this.dirty = true;
  }

  setSelected(id?: string) {
    this.features.setSelected(id);
    this.dirty = true;
  }

  setContours(on: boolean) {
    this.uniforms.contoursOn.value = on ? 1 : 0;
    this.dirty = true;
  }

  setPadding(padding: { right: number; bottom: number }) {
    if (padding.right === this.padding.right && padding.bottom === this.padding.bottom) return;
    this.padding = padding;
    this.applyProjection();
  }

  setPhotos(on: boolean) {
    this.uniforms.photosOn.value = on ? 1 : 0;
    this.dirty = true;
  }

  setDraft(draft?: Draft) {
    this.draw.set(draft);
    this.features.setHovered(undefined);
    if (!draft || draft.active === undefined || draft.locked) this.draw.setCursor(undefined);
    else if (this.crosshair) this.draw.setCursor(this.centreLonLat() ?? undefined);
    this.dirty = true;
  }

  private get draft() {
    const d = this.draw.current;
    return d && !d.locked ? d : undefined;
  }

  centreLonLat(): Position | null {
    const c = this.visibleCentre();
    const p = this.pick(c.x, c.y);
    return p ? this.lonLatOf(p) : null;
  }

  centreOn(p: Position) {
    const c = this.getCamera();
    this.flyToCamera({ ...c, lon: p[0], lat: p[1] }, 450);
  }

  // Tilts around the ground point in view; resolves once done or when the user takes over.
  tiltTo(pitch: number, heading: number | undefined, ms: number) {
    this.orbit?.done();
    return new Promise<void>((resolve) => {
      const pivot = this.centrePivot();
      const [gx, gy] = this.frame.toGlobal(pivot);
      const yaw = heading === undefined ? this.yaw : this.yaw + wrapAngle(-MathUtils.degToRad(heading) - this.yaw);
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.fly = null;
      this.settle = null;
      this.orbit = {
        gx,
        gy,
        h: pivot.y,
        dist: this.camera.position.distanceTo(pivot),
        a: { yaw: this.yaw, pitch: this.pitch },
        b: { yaw, pitch: Math.max(PITCH_MIN, Math.min(PITCH_MAX, -MathUtils.degToRad(pitch))) },
        t0: performance.now(),
        ms: reduced ? 0 : ms,
        done: () => {
          this.orbit = null;
          resolve();
        },
      };
      this.dirty = true;
    });
  }

  getCamera(): Camera3D {
    const pivot = this.centrePivot();
    const [gx, gy] = this.frame.toGlobal(pivot);
    return {
      lon: gx2lon(gx),
      lat: gy2lat(gy),
      distance: this.camera.position.distanceTo(pivot),
      heading: ((-MathUtils.radToDeg(this.yaw) % 360) + 360) % 360,
      pitch: -MathUtils.radToDeg(this.pitch),
    };
  }

  flyToCamera(c: Camera3D, ms?: number) {
    const target = this.frame.toLocal(lon2gx(c.lon), lat2gy(c.lat), 0);
    target.y = this.tiles.groundAt(target.x, target.z) ?? this.centrePivot().y;
    const yaw = -MathUtils.degToRad(c.heading);
    const pitch = -MathUtils.degToRad(c.pitch);
    const pos = target.clone().sub(this.forward(yaw, pitch).multiplyScalar(c.distance));
    const [gx, gy] = this.frame.toGlobal(pos);
    this.startFly({ gx, gy, h: pos.y, yaw, pitch }, ms);
  }

  // From the downhill side, so the void under the line shows.
  flyToLine(a: Position, b: Position) {
    const pa = this.frame.toLocal(lon2gx(a[0]), lat2gy(a[1]), 0);
    const pb = this.frame.toLocal(lon2gx(b[0]), lat2gy(b[1]), 0);
    const ground = (v: Vector3) => this.tiles.groundAt(v.x, v.z);
    pa.y = ground(pa) ?? this.centrePivot().y;
    pb.y = ground(pb) ?? pa.y;
    const mid = pa.clone().lerp(pb, 0.5);
    const L = pa.distanceTo(pb);
    mid.y -= 0.025 * L;
    const along = pb.clone().sub(pa).setY(0);
    if (along.lengthSq() < 1e-6) along.set(1, 0, 0);
    along.normalize();
    const side = new Vector3(-along.z, 0, along.x);
    const probe = (s: number) => ground(mid.clone().addScaledVector(side, 60 * s)) ?? 0;
    const s = probe(1) < probe(-1) ? 1 : -1;
    const dist = Math.max(160, L * 1.15);
    const pos = mid.clone().addScaledVector(side, dist * s).add(new Vector3(0, dist * 0.35, 0));
    this.flyToLook(pos, mid);
  }

  flyToPoint(p: Position, distance: number) {
    const target = this.frame.toLocal(lon2gx(p[0]), lat2gy(p[1]), 0);
    target.y = this.tiles.groundAt(target.x, target.z) ?? this.centrePivot().y;
    const pos = target.clone().sub(this.forward(this.yaw, MathUtils.degToRad(-45)).multiplyScalar(distance));
    this.flyToLook(pos, target);
  }

  resetNorth() {
    const pivot = this.centrePivot();
    const dist = this.camera.position.distanceTo(pivot);
    const pos = pivot.clone().sub(this.forward(0, this.pitch).multiplyScalar(dist));
    const [cx, cy] = this.frame.toGlobal(pos);
    this.startFly({ gx: cx, gy: cy, h: pos.y, yaw: 0, pitch: this.pitch }, 600);
  }

  zoomBy(factor: number) {
    this.stopAutomation();
    this.zoomAround(this.centrePivot(), factor);
    this.dirty = true;
  }

  focus() {
    this.renderer.domElement.focus();
  }

  dispose() {
    this.disposed = true;
    this.orbit?.done();
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.tiles.dispose();
    this.features.dispose();
    this.draw.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.labelRoot.remove();
  }

  private forward(yaw: number, pitch: number) {
    return new Vector3(0, 0, -1).applyEuler(new Euler(pitch, yaw, 0, 'YXZ'));
  }

  private applyRot() {
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private setCamera(c: Camera3D, initial: boolean) {
    const gx = lon2gx(c.lon);
    const gy = lat2gy(Math.max(-MAX_LAT, Math.min(MAX_LAT, c.lat)));
    if (initial) this.frame.set(gx, gy);
    this.tiles.onOriginChanged();
    this.yaw = -MathUtils.degToRad(c.heading);
    this.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, -MathUtils.degToRad(c.pitch)));
    const target = this.frame.toLocal(gx, gy, 0);
    this.camera.position.copy(target).sub(this.forward(this.yaw, this.pitch).multiplyScalar(c.distance));
    this.applyRot();
    this.settle = { gx, gy, h: 0 };
    this.dirty = true;
  }

  private flyToLook(pos: Vector3, target: Vector3) {
    const dir = target.clone().sub(pos).normalize();
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, Math.asin(dir.y)));
    const [gx, gy] = this.frame.toGlobal(pos);
    this.startFly({ gx, gy, h: pos.y, yaw, pitch });
  }

  private startFly(b: Pose, ms = 1600) {
    this.settle = null;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const [gx, gy] = this.frame.toGlobal(this.camera.position);
    b.yaw = this.yaw + wrapAngle(b.yaw - this.yaw);
    this.fly = { a: { gx, gy, h: this.camera.position.y, yaw: this.yaw, pitch: this.pitch }, b, t0: performance.now(), ms: reduced ? 0 : ms };
    this.dirty = true;
  }

  private stepFly(now: number) {
    const fly = this.fly!;
    const t = fly.ms ? Math.min(1, (now - fly.t0) / fly.ms) : 1;
    const k = easeInOut(t);
    const { a, b } = fly;
    const L = (u: number, v: number) => u + (v - u) * k;
    const arc = Math.min(8000, Math.hypot(b.gx - a.gx, b.gy - a.gy) * 0.25) * Math.sin(Math.PI * k);
    this.frame.toLocal(L(a.gx, b.gx), L(a.gy, b.gy), L(a.h, b.h) + arc, this.camera.position);
    this.yaw = L(a.yaw, b.yaw);
    this.pitch = L(a.pitch, b.pitch);
    this.applyRot();
    if (t === 1) this.fly = null;
  }

  private stopAutomation() {
    this.fly = null;
    this.settle = null;
    this.orbit?.done();
  }

  private stepOrbit(now: number) {
    const o = this.orbit!;
    const t = o.ms ? Math.min(1, (now - o.t0) / o.ms) : 1;
    const k = easeInOut(t);
    this.yaw = o.a.yaw + (o.b.yaw - o.a.yaw) * k;
    this.pitch = o.a.pitch + (o.b.pitch - o.a.pitch) * k;
    const pivot = this.frame.toLocal(o.gx, o.gy, o.h);
    this.camera.position.copy(pivot).sub(this.forward(this.yaw, this.pitch).multiplyScalar(o.dist));
    this.applyRot();
    if (t === 1) o.done();
  }

  // Never while a gesture holds a point: the grab point would move with the origin.
  private recentreIfFar() {
    if (this.gesture) return;
    const d = Math.hypot(this.camera.position.x, this.camera.position.z);
    if (!Number.isFinite(d) || d < RECENTRE_M) return;
    const [cx, cy] = this.frame.toGlobal(this.camera.position);
    const h = this.camera.position.y;
    this.frame.set(cx, cy);
    this.tiles.onOriginChanged();
    this.frame.toLocal(cx, cy, h, this.camera.position);
  }

  private keepAboveGround() {
    const g = this.tiles.groundAt(this.camera.position.x, this.camera.position.z);
    if (g !== null && this.camera.position.y < g + MIN_CLEARANCE_M) this.camera.position.y = g + MIN_CLEARANCE_M;
    // Stay within mercator's useful band.
    const [gx, gy] = this.frame.toGlobal(this.camera.position);
    const lat = gy2lat(gy);
    if (Math.abs(lat) > MAX_LAT) this.frame.toLocal(gx, lat2gy(Math.sign(lat) * MAX_LAT), this.camera.position.y, this.camera.position);
    return g;
  }

  private rotateAround(pivot: Vector3, dYaw: number, dPitch: number) {
    const np = Math.min(PITCH_MAX, Math.max(PITCH_MIN, this.pitch + dPitch));
    dPitch = np - this.pitch;
    const off = this.camera.position.clone().sub(pivot);
    off.applyAxisAngle(UP, dYaw);
    this.yaw += dYaw;
    const right = new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    off.applyAxisAngle(right, dPitch);
    this.pitch = np;
    this.camera.position.copy(pivot).add(off);
    this.applyRot();
  }

  private zoomAround(pivot: Vector3, f: number) {
    const off = this.camera.position.clone().sub(pivot);
    const len = off.length();
    if (!(len > 0)) return;
    const nl = Math.min(200000, Math.max(20, len * f));
    this.camera.position.copy(pivot).addScaledVector(off, nl / len);
  }

  private setRay(x: number, y: number) {
    this.camera.updateMatrixWorld();
    this.ndc.set((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1);
    this.rc.setFromCamera(this.ndc, this.camera);
  }

  // A screen ray marched against the loaded height field.
  private pick(x: number, y: number) {
    this.setRay(x, y);
    const o = this.rc.ray.origin;
    const d = this.rc.ray.direction;
    const p = new Vector3();
    let t = 0;
    for (let i = 0; i < 1500 && t < this.viewDist; i++) {
      const step = Math.max(1, t * 0.012);
      t += step;
      p.copy(o).addScaledVector(d, t);
      const g = this.tiles.groundAt(p.x, p.z);
      if (g !== null && p.y < g) {
        let lo = t - step;
        let hi = t;
        for (let k = 0; k < 10; k++) {
          const m = (lo + hi) / 2;
          p.copy(o).addScaledVector(d, m);
          const gm = this.tiles.groundAt(p.x, p.z);
          if (gm !== null && p.y < gm) hi = m;
          else lo = m;
        }
        return p.copy(o).addScaledVector(d, hi);
      }
    }
    return null;
  }

  private visibleCentre() {
    return { x: (this.width - this.padding.right) / 2, y: (this.height - this.padding.bottom) / 2 };
  }

  // Before the terrain under the centre has loaded, the ground is taken as flat at the last known height.
  private centrePivot() {
    const c = this.visibleCentre();
    const hit = this.pick(c.x, c.y);
    if (hit) return hit;
    const h = this.settle?.h ?? this.tiles.groundAt(this.camera.position.x, this.camera.position.z) ?? 0;
    this.setRay(c.x, c.y);
    const d = this.rc.ray.direction;
    const t = d.y < -1e-3 ? (h - this.camera.position.y) / d.y : -1;
    return this.camera.position.clone().addScaledVector(d, t > 0 && t < this.viewDist ? t : 2000);
  }

  private pivotAt(x: number, y: number) {
    const p = this.pick(x, y);
    if (p) return p;
    this.setRay(x, y);
    return this.camera.position.clone().addScaledVector(this.rc.ray.direction, 2000);
  }

  private rayPlane(x: number, y: number, h: number) {
    this.setRay(x, y);
    const d = this.rc.ray.direction;
    if (d.y > -1e-3) return null;
    const t = (h - this.camera.position.y) / d.y;
    const alt = this.camera.position.y - h;
    if (t > Math.max(alt, 50) * GRAB_MAX) return null;
    return this.camera.position.clone().addScaledVector(d, t);
  }

  private altitude() {
    const g = this.tiles.groundAt(this.camera.position.x, this.camera.position.z);
    return Math.max(50, this.camera.position.y - (g ?? this.camera.position.y - 500));
  }

  private lonLatOf(p: Vector3): Position {
    const [gx, gy] = this.frame.toGlobal(p);
    return [gx2lon(gx), gy2lat(gy)];
  }

  private startPan(x: number, y: number): Gesture {
    const p = this.pick(x, y);
    const ok = p && Math.hypot(p.x - this.camera.position.x, p.z - this.camera.position.z) < this.altitude() * GRAB_MAX;
    return { type: 'pan', h: ok ? p.y : null, grab: ok ? p : null, x, y };
  }

  private movePan(g: Extract<Gesture, { type: 'pan' }>, x: number, y: number) {
    const px = Math.hypot(x - g.x, y - g.y);
    const cap = (px * 6 * this.altitude()) / this.focal;
    let dx = 0;
    let dz = 0;
    const cur = g.grab && this.rayPlane(x, y, g.h!);
    if (cur && g.grab) {
      dx = g.grab.x - cur.x;
      dz = g.grab.z - cur.z;
    } else {
      g.grab = null;
      const s = (1.5 * this.altitude()) / this.focal;
      const mx = x - g.x;
      const my = y - g.y;
      dx = -(Math.cos(this.yaw) * mx + Math.sin(this.yaw) * my) * s;
      dz = (Math.sin(this.yaw) * mx - Math.cos(this.yaw) * my) * s;
    }
    const m = Math.hypot(dx, dz);
    g.x = x;
    g.y = y;
    // An event with no movement next to a far ray gives 0 × Infinity.
    if (!Number.isFinite(m) || m === 0) return;
    if (m > cap) {
      // Move only `cap`, and slide the grab point by the rest so the drag does not catch up later.
      const rest = 1 - cap / m;
      if (g.grab) {
        g.grab.x -= dx * rest;
        g.grab.z -= dz * rest;
      }
      dx *= cap / m;
      dz *= cap / m;
    }
    this.camera.position.x += dx;
    this.camera.position.z += dz;
  }

  private point(e: { clientX: number; clientY: number }) {
    const r = this.container.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private bindInput(canvas: HTMLCanvasElement) {
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // A pointer that already ended cannot be captured.
      }
      this.stopAutomation();
      const { x, y } = this.point(e);
      this.ptrs.set(e.pointerId, { x, y });
      if (this.ptrs.size === 1) {
        this.down = { x, y, t: performance.now() };
        const handle = this.draft && e.button === 0 && !this.crosshair ? this.draw.handleAt(x, y) : undefined;
        if (handle) {
          const v = handle.mid ? this.insertVertex(handle.f, handle.v) : handle.v;
          this.gesture = { type: 'vertex', f: handle.f, v, moved: handle.mid, grabY: handle.grabY };
        } else if (e.button === 2 || e.ctrlKey || e.shiftKey) this.gesture = { type: 'rotate', pivot: this.centrePivot(), x, y };
        else this.gesture = this.startPan(x, y);
      } else if (this.ptrs.size === 2) {
        this.down = undefined;
        const [a, b] = [...this.ptrs.values()];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        this.gesture = { type: 'two', pivot: this.pivotAt(mx, my), dist: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), my };
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const { x, y } = this.point(e);
      const p = this.ptrs.get(e.pointerId);
      if (!p || !this.gesture) {
        if (e.pointerType === 'mouse') this.queueHover(x, y);
        return;
      }
      p.x = x;
      p.y = y;
      const g = this.gesture;
      if (g.type === 'pan' && this.ptrs.size === 1) this.movePan(g, x, y);
      else if (g.type === 'vertex') {
        if (!g.moved && this.down && Math.hypot(x - this.down.x, y - this.down.y) < CLICK_PX) return;
        g.moved = true;
        this.dragVertex(g.f, g.v, x, y + g.grabY, false);
      }
      else if (g.type === 'rotate') {
        this.rotateAround(g.pivot, (x - g.x) * 0.005, -(y - g.y) * 0.005);
        g.x = x;
        g.y = y;
      } else if (g.type === 'two' && this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()];
        const my = (a.y + b.y) / 2;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const da = wrapAngle(ang - g.ang);
        this.rotateAround(g.pivot, da, -(my - g.my) * 0.005);
        if (dist > 10 && g.dist > 10) this.zoomAround(g.pivot, g.dist / dist);
        Object.assign(g, { dist, ang, my });
      }
      this.dirty = true;
    });
    const up = (e: PointerEvent) => {
      const { x, y } = this.point(e);
      const g = this.gesture;
      this.ptrs.delete(e.pointerId);
      if (g?.type === 'vertex') {
        if (g.moved) this.dragVertex(g.f, g.v, x, y + g.grabY, true);
        else this.events.onDraftVertex?.(g.f, g.v);
      }
      const click = this.down && Math.hypot(x - this.down.x, y - this.down.y) < CLICK_PX && e.type === 'pointerup';
      if (this.ptrs.size === 1) {
        const [p] = this.ptrs.values();
        this.gesture = this.startPan(p.x, p.y);
      } else if (this.ptrs.size === 0) this.gesture = null;
      if (click && g?.type !== 'vertex') this.click(x, y);
      this.down = undefined;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => {
      if (this.ptrs.size === 0) this.features.setHovered(undefined);
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.stopAutomation();
        const { x, y } = this.point(e);
        const dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
        this.zoomAround(this.pivotAt(x, y), Math.exp(dy * 0.0015));
        this.dirty = true;
      },
      { passive: false },
    );
    canvas.addEventListener('keydown', (e) => {
      const step = (60 * this.altitude()) / this.focal;
      const moves: Record<string, () => void> = {
        ArrowUp: () => (e.shiftKey ? this.rotateAround(this.centrePivot(), 0, 0.05) : this.moveBy(0, -step)),
        ArrowDown: () => (e.shiftKey ? this.rotateAround(this.centrePivot(), 0, -0.05) : this.moveBy(0, step)),
        ArrowLeft: () => (e.shiftKey ? this.rotateAround(this.centrePivot(), 0.05, 0) : this.moveBy(-step, 0)),
        ArrowRight: () => (e.shiftKey ? this.rotateAround(this.centrePivot(), -0.05, 0) : this.moveBy(step, 0)),
        '+': () => this.zoomAround(this.centrePivot(), 0.8),
        '=': () => this.zoomAround(this.centrePivot(), 0.8),
        '-': () => this.zoomAround(this.centrePivot(), 1.25),
      };
      const move = moves[e.key];
      if (!move) return;
      e.preventDefault();
      this.stopAutomation();
      move();
      this.dirty = true;
    });
  }

  // Screen right and screen up, along the ground.
  private moveBy(right: number, down: number) {
    this.camera.position.x += Math.cos(this.yaw) * right + Math.sin(this.yaw) * down;
    this.camera.position.z += -Math.sin(this.yaw) * right + Math.cos(this.yaw) * down;
  }

  private queueHover(x: number, y: number) {
    this.hoverAt = { x, y };
    if (this.hoverQueued) return;
    this.hoverQueued = true;
    requestAnimationFrame(() => {
      this.hoverQueued = false;
      if (!this.hoverAt || this.disposed) return;
      const { x: hx, y: hy } = this.hoverAt;
      const canvas = this.renderer.domElement;
      const draft = this.draft;
      if (draft) {
        const handle = this.draw.handleAt(hx, hy);
        canvas.style.cursor = handle ? 'grab' : 'crosshair';
        if (draft.active !== undefined) {
          const p = this.pick(hx, hy);
          this.draw.setCursor(p ? this.lonLatOf(p) : undefined);
          this.dirty = true;
        }
        return;
      }
      const id = this.features.pickLine(this.camera, hx, hy, this.width, this.height);
      this.features.setHovered(id);
      canvas.style.cursor = id ? 'pointer' : '';
      this.dirty = true;
    });
  }

  private click(x: number, y: number) {
    if (this.draft) {
      const handle = this.draw.handleAt(x, y);
      if (handle) {
        const v = handle.mid ? this.insertVertex(handle.f, handle.v) : handle.v;
        if (handle.mid) this.events.onDraftChange?.(this.draft.features, true, { f: handle.f, v });
        else this.events.onDraftVertex?.(handle.f, v);
        return;
      }
      if (this.crosshair) return;
      const p = this.pick(x, y);
      if (p) this.events.onDraftPlace?.(this.lonLatOf(p));
      return;
    }
    const f = this.features.pick(this.camera, x, y, this.width, this.height, () => {
      const p = this.pick(x, y);
      return p ? (this.lonLatOf(p) as [number, number]) : null;
    });
    this.events.onPick(f);
  }

  private moveVertex(f: number, v: number, p: Position, final: boolean) {
    const draft = this.draft;
    if (!draft?.features[f]) return;
    const features = draft.features.map((feature, i) => (i === f ? { ...feature, coords: feature.coords.map((c, j) => (j === v ? p : c)) } : feature));
    this.draw.set({ ...draft, features });
    this.events.onDraftChange?.(features, final);
    this.dirty = true;
  }

  private dragVertex(f: number, v: number, x: number, y: number, final: boolean) {
    const p = this.pick(x, y);
    if (p) this.moveVertex(f, v, this.lonLatOf(p), final);
    else if (final && this.draft) this.events.onDraftChange?.(this.draft.features, true);
  }

  private insertVertex(f: number, segment: number) {
    const draft = this.draft!;
    const feature = draft.features[f];
    const a = feature.coords[segment];
    const b = feature.coords[(segment + 1) % feature.coords.length];
    const coords = [...feature.coords];
    coords.splice(segment + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    const features = draft.features.map((x, i) => (i === f ? { ...x, coords } : x));
    this.draw.set({ ...draft, features, selected: { f, v: segment + 1 } });
    this.events.onDraftChange?.(features, false);
    return segment + 1;
  }

  private followCrosshair() {
    const draft = this.draft;
    if (!this.crosshair || !draft || this.fly || this.orbit) return;
    const p = this.centreLonLat();
    if (!p) return;
    const sel = draft.selected;
    if (sel) {
      const c = draft.features[sel.f]?.coords[sel.v];
      if (c && (c[0] !== p[0] || c[1] !== p[1])) {
        this.moveVertex(sel.f, sel.v, p, false);
        this.followed = true;
      }
    } else if (draft.active !== undefined) this.draw.setCursor(p);
  }

  private resize() {
    this.width = Math.max(1, this.container.clientWidth);
    this.height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(this.width, this.height, false);
    this.features.setResolution(this.width, this.height);
    this.draw.setResolution(this.width, this.height);
    this.applyProjection();
  }

  // With a card over part of the map, the camera centres on the part left visible, like Mapbox's padding.
  private applyProjection() {
    const W = this.width;
    const H = this.height;
    const w = Math.max(1, W - this.padding.right);
    const h = Math.max(1, H - this.padding.bottom);
    const tanHalf = Math.tan(MathUtils.degToRad(FOV_DEGREES / 2));
    this.focal = H / (2 * tanHalf);
    if (w === W && h === H) {
      this.camera.fov = FOV_DEGREES;
      this.camera.aspect = W / H;
      this.camera.clearViewOffset();
    } else {
      const fullW = 2 * W - w;
      const fullH = 2 * H - h;
      this.camera.fov = MathUtils.radToDeg(2 * Math.atan((fullH / H) * tanHalf));
      this.camera.aspect = fullW / fullH;
      this.camera.setViewOffset(fullW, fullH, W - w, H - h, W, H);
    }
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const cp = this.camera.position;
    if (Number.isFinite(cp.x + cp.y + cp.z + this.yaw + this.pitch)) {
      this.lastGood.pos.copy(cp);
      this.lastGood.yaw = this.yaw;
      this.lastGood.pitch = this.pitch;
    } else {
      console.warn('Non-finite 3D camera, restored');
      cp.copy(this.lastGood.pos);
      this.yaw = this.lastGood.yaw;
      this.pitch = this.lastGood.pitch;
      this.applyRot();
      this.gesture = null;
      this.fly = null;
    }
    if (this.fly) {
      this.stepFly(now);
      this.dirty = true;
    }
    if (this.orbit) {
      this.stepOrbit(now);
      this.dirty = true;
    }
    this.recentreIfFar();
    if (this.settle) this.followGround();
    const g = this.keepAboveGround();

    const sig = `${cp.x.toFixed(2)},${cp.y.toFixed(2)},${cp.z.toFixed(2)},${this.yaw.toFixed(4)},${this.pitch.toFixed(4)},${this.frame.gen}`;
    if (sig !== this.lastSig) {
      this.lastSig = sig;
      this.lastMoveAt = now;
      this.idleSent = false;
      this.dirty = true;
      this.followCrosshair();
    } else if (!this.idleSent && !this.gesture && !this.fly && !this.orbit && now - this.lastMoveAt > IDLE_MS) {
      this.idleSent = true;
      if (this.followed && this.draft) this.events.onDraftChange?.(this.draft.features, true);
      this.followed = false;
      this.events.onCameraIdle(this.getCamera());
    }

    let featuresChanged = false;
    if (now - this.lastFeatureUpdate > 500) {
      this.lastFeatureUpdate = now;
      featuresChanged = this.features.update(this.camera, Date.now() / 1000);
      this.reportStatus();
    }
    if (this.draw.update()) {
      featuresChanged = true;
      this.reportPreview();
    }
    if (!this.dirty && !featuresChanged && this.tiles.loadingCount === 0) {
      this.lastFrameAt = 0;
      return;
    }
    this.dirty = false;

    const alt = Math.max(10, cp.y - (g ?? 0));
    this.camera.near = Math.min(100, Math.max(1, alt * 0.02));
    this.viewDist = Math.min(250000, Math.max(40000, alt * 60));
    this.camera.far = this.viewDist * 1.2;
    this.camera.updateProjectionMatrix();
    const fog = this.scene.fog as Fog;
    fog.near = this.viewDist * 0.35;
    fog.far = this.viewDist;
    this.tiles.select(this.camera, this.viewDist, this.focal);
    const level = this.draft ? this.draw.levelHeight() : undefined;
    this.uniforms.levelOn.value = level === undefined ? 0 : 1;
    this.uniforms.level.value = level ?? 0;
    this.renderer.render(this.scene, this.camera);
    this.features.placeLabels(this.camera, this.width, this.height);
    this.draw.place(this.camera, this.width, this.height);
    this.watchFrameTime(now);
  };

  private followGround() {
    const s = this.settle!;
    if (this.gesture || this.fly) {
      this.settle = null;
      return;
    }
    const t = this.frame.toLocal(s.gx, s.gy, 0);
    const h = this.tiles.groundAt(t.x, t.z);
    if (h === null || Math.abs(h - s.h) < 0.5) return;
    this.camera.position.y += h - s.h;
    s.h = h;
  }

  private reportStatus() {
    const c = this.visibleCentre();
    const p = this.pick(c.x, c.y);
    let coarse: number | undefined;
    if (p && this.tiles.lastTerrainZoom < COARSE_TERRAIN_ZOOM && this.altitude() < 6000) {
      const [, gy] = this.frame.toGlobal(p);
      coarse = Math.round((C * Math.cos((gy2lat(gy) * Math.PI) / 180)) / 2 ** this.tiles.lastTerrainZoom / 512);
    }
    const status: EngineStatus = {
      loading: this.tiles.loadingCount > 0 && this.tiles.rendered.length < 4,
      coarse,
      sources: [...this.tiles.sourcesShown()].sort(),
      shown: this.tiles.rendered.length > 0,
      failed: this.tiles.unavailable,
    };
    const key = JSON.stringify(status);
    if (key === this.lastStatus) return;
    this.lastStatus = key;
    this.events.onStatus(status);
  }

  private reportPreview() {
    const p = this.draw.preview;
    const key = p ? JSON.stringify(Object.values(p).map((v) => Math.round(v ?? 0))) : '';
    if (key === this.lastPreview) return;
    this.lastPreview = key;
    this.events.onDraftPreview?.(p);
  }

  // Suggests Light once, when HD keeps rendering slowly for a few seconds.
  private watchFrameTime(now: number) {
    const dt = this.lastFrameAt ? now - this.lastFrameAt : 0;
    this.lastFrameAt = now;
    if (this.quality !== 'hd' || this.slowReported || !dt) return;
    if (dt < SLOW_FRAME_MS || document.hidden) {
      this.slowSince = 0;
      return;
    }
    if (!this.slowSince) this.slowSince = now;
    if (now - this.slowSince > 5000) {
      this.slowReported = true;
      this.events.onSlow();
    }
  }
}
