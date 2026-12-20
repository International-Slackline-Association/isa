import { Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, ShapeUtils, Vector2, Vector3 } from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

import type { Position } from 'geojson';

import { Draft, DraftFeature, DraftPreview } from '../../Draw/draft';
import { GHOST, hasPin, HEAD_PX, hintHtml, midpointHtml, STEM_PX, vertexHtml } from '../../Draw/handles';
import { drape, drapedFill, Ground, SAG } from './features';
import { Frame } from './frame';
import { lat2gy, lon2gx } from './geo';

// `grabY`: how far above the point it was grabbed (a pin's head), kept while dragging.
export type DraftHandle = { f: number; v: number; mid: boolean; grabY: number };

const ANCHOR_RADIUS_M = 3;
const HIT_PX = 16;
const MID_HIT_PX = 10;

type Spot = { el: HTMLDivElement; at: Vector3; handle?: DraftHandle; pin: boolean; screen?: Vector2 };

export class DrawLayer {
  readonly group = new Group();
  private root: HTMLDivElement;
  private draft?: Draft;
  private cursor?: Position;
  private sig = '';
  private retryAt = 0;
  private spots: Spot[] = [];
  private lineMat = new LineMaterial({ linewidth: 4, worldUnits: false });
  // The same line faintly through the terrain, so a line cutting through a ridge still shows where it runs.
  private hiddenLineMat = new LineMaterial({ linewidth: 2, worldUnits: false, depthTest: false, transparent: true, opacity: 0.35 });
  private pathMat = new LineMaterial({ linewidth: 3.5, worldUnits: false, depthTest: false });
  private previewAirMat = new LineMaterial({ linewidth: 2.5, worldUnits: false, dashed: true });
  private previewMat = new LineMaterial({ linewidth: 2.5, worldUnits: false, dashed: true, depthTest: false });
  private ghostAirMat = new LineMaterial({ color: new Color(GHOST).getHex(), linewidth: 2, worldUnits: false, dashed: true });
  private ghostMat = new LineMaterial({ color: new Color(GHOST).getHex(), linewidth: 2, worldUnits: false, dashed: true, depthTest: false });
  private fillMat = new MeshBasicMaterial({ transparent: true, opacity: 0.25, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  private v = new Vector3();
  private levelH?: number;
  preview?: DraftPreview;

  constructor(
    private frame: Frame,
    private ground: Ground,
    private zoom: () => number,
    container: HTMLElement,
  ) {
    this.group.renderOrder = 10;
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
    container.appendChild(this.root);
  }

  private get materials() {
    return [this.lineMat, this.hiddenLineMat, this.pathMat, this.previewAirMat, this.previewMat, this.ghostAirMat, this.ghostMat];
  }

  setResolution(w: number, h: number) {
    for (const m of this.materials) m.resolution.set(w, h);
  }

  set(draft?: Draft) {
    this.draft = draft;
    if (draft) {
      const c = new Color(draft.color).getHex();
      for (const m of [this.lineMat, this.hiddenLineMat, this.pathMat, this.previewAirMat, this.previewMat]) m.color.setHex(c);
      this.fillMat.color.setHex(c);
    }
    this.sig = '';
  }

  get current() {
    return this.draft;
  }

  setCursor(p?: Position) {
    if (p?.[0] === this.cursor?.[0] && p?.[1] === this.cursor?.[1]) return;
    this.cursor = p;
    this.sig = '';
  }

  // Height of the first anchor's ground, for the level band.
  levelHeight() {
    return this.levelH;
  }

  private local(c: Position) {
    return this.frame.toLocal(lon2gx(c[0]), lat2gy(c[1]), 0);
  }

  private anchorAt(c: Position) {
    const p = this.local(c);
    let best: number | null = null;
    for (let i = 0; i <= 8; i++) {
      const r = i === 0 ? 0 : ANCHOR_RADIUS_M;
      const a = (i * Math.PI) / 4;
      const h = this.ground(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
      if (h === null) return null;
      best = best === null ? h : Math.max(best, h);
    }
    p.y = best!;
    return p;
  }

  private sagLine(a: Vector3, b: Vector3) {
    const L = a.distanceTo(b);
    const out: number[] = [];
    for (let k = 0; k <= 32; k++) {
      const t = k / 32;
      const v = a.clone().lerp(b, t);
      v.y += 1 - SAG * L * 4 * t * (1 - t);
      out.push(v.x, v.y, v.z);
    }
    return out;
  }

  private addLine(positions: number[], mat: LineMaterial, dashed = false) {
    if (positions.length < 6) return;
    const g = new LineGeometry();
    g.setPositions(positions);
    const line = new Line2(g, mat);
    if (dashed) {
      line.computeLineDistances();
      const start = new Vector3(positions[0], positions[1], positions[2]);
      const end = new Vector3(positions[positions.length - 3], positions[positions.length - 2], positions[positions.length - 1]);
      mat.dashSize = Math.max(0.5, start.distanceTo(end) / 30);
      mat.gapSize = mat.dashSize * 0.7;
    }
    line.renderOrder = 10;
    this.group.add(line);
  }

  private addShape(f: DraftFeature, closedRing: boolean, air: LineMaterial, ground: LineMaterial, dashed: boolean) {
    if (f.kind === 'line') {
      if (f.coords.length < 2) return true;
      const a = this.anchorAt(f.coords[0]);
      const b = this.anchorAt(f.coords[1]);
      if (!a || !b) return false;
      this.addLine(this.sagLine(a, b), air, dashed);
      if (air === this.lineMat) this.addLine(this.sagLine(a, b), this.hiddenLineMat);
      return true;
    }
    if (f.kind === 'point' || f.coords.length < 2) return true;
    const ring = closedRing && f.coords.length >= 3 ? [...f.coords, f.coords[0]] : f.coords;
    const pts = drape(this.frame, this.ground, ring, 5, 1.5);
    this.addLine(pts.flatMap((p) => [p.x, p.y, p.z]), ground, dashed);
    return true;
  }

  private clear() {
    for (const c of [...this.group.children]) {
      this.group.remove(c);
      (c as Line2 | Mesh).geometry.dispose();
    }
    this.root.replaceChildren();
    this.spots = [];
  }

  private addSpot(at: Vector3, html: string, pin: boolean, handle?: DraftHandle) {
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;top:0;display:none';
    el.innerHTML = html;
    this.root.appendChild(el);
    this.spots.push({ el, at, pin, handle });
  }

  // Returns whether anything changed.
  update() {
    const d = this.draft;
    if (!d) {
      if (this.sig) {
        this.sig = '';
        this.clear();
        this.levelH = undefined;
        this.preview = undefined;
        return true;
      }
      return false;
    }
    const zooms = d.features.flatMap((f) => f.coords.map((c) => {
      const p = this.local(c);
      this.ground(p.x, p.z);
      return this.zoom();
    }));
    const sig = `${this.frame.gen}|${zooms.join(',')}|${JSON.stringify(d)}|${this.cursor?.join(',')}`;
    if (sig === this.sig && performance.now() < this.retryAt) return false;
    this.clear();
    let complete = true;

    for (const g of d.ghost) complete = this.addShape(g, g.kind === 'area', this.ghostAirMat, this.ghostMat, true) && complete;
    d.features.forEach((f, i) => {
      complete = this.addShape(f, f.kind === 'area' && i !== d.active, this.lineMat, this.pathMat, false) && complete;
      if (f.kind === 'area' && i !== d.active && f.coords.length >= 3) this.addFill(f.coords);
    });
    complete = this.addPreview(d) && complete;

    const lineFeature = d.features.find((f) => f.kind === 'line');
    this.levelH = lineFeature?.coords[0] ? this.anchorAt(lineFeature.coords[0])?.y : undefined;

    d.features.forEach((f, fi) => {
      const editable = !d.locked;
      f.coords.forEach((c, vi) => {
        const at = hasPin(f.kind) ? this.anchorAt(c) : this.local(c);
        if (!at) return;
        if (!hasPin(f.kind)) at.y = (this.ground(at.x, at.z) ?? 0) + 1.5;
        const selected = d.selected?.f === fi && d.selected.v === vi;
        this.addSpot(at, vertexHtml(f.kind, d.color, vi, selected), hasPin(f.kind), editable ? { f: fi, v: vi, mid: false, grabY: 0 } : undefined);
      });
      if (!editable || hasPin(f.kind) || fi === d.active || f.coords.length < 2) return;
      const n = f.coords.length;
      const segments = f.kind === 'area' ? n : n - 1;
      for (let s = 0; s < segments; s++) {
        const a = f.coords[s];
        const b = f.coords[(s + 1) % n];
        const at = this.local([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
        at.y = (this.ground(at.x, at.z) ?? 0) + 1.5;
        this.addSpot(at, midpointHtml(d.color), false, { f: fi, v: s, mid: true, grabY: 0 });
      }
    });
    for (const h of d.hints) {
      const at = this.local(h);
      at.y = (this.ground(at.x, at.z) ?? 0) + 1;
      this.addSpot(at, hintHtml(), false);
    }
    this.preview = this.measurePreview(d);
    // Until the terrain under every point has loaded, built again every half second.
    this.sig = sig;
    this.retryAt = complete ? Infinity : performance.now() + 500;
    return true;
  }

  private addFill(coords: Position[]) {
    const flat = [...coords, coords[0]].map((c) => this.local(c));
    const area = Math.abs(ShapeUtils.area(flat.map((v) => new Vector2(v.x, v.z))));
    const fill = drapedFill(this.ground, flat, Math.max(4, Math.sqrt(area) / 16));
    if (fill) {
      const mesh = new Mesh(fill, this.fillMat);
      mesh.renderOrder = 9;
      this.group.add(mesh);
    }
  }

  private addPreview(d: Draft) {
    const f = d.active !== undefined ? d.features[d.active] : undefined;
    if (!f || !this.cursor || d.locked || !f.coords.length) return true;
    const last = f.coords[f.coords.length - 1];
    if (f.kind === 'line') {
      const a = this.anchorAt(last);
      const b = this.anchorAt(this.cursor);
      if (!a || !b) return false;
      this.addLine(this.sagLine(a, b), this.previewAirMat, true);
      return true;
    }
    const band = f.kind === 'area' && f.coords.length >= 2 ? [last, this.cursor, f.coords[0]] : [last, this.cursor];
    const pts = drape(this.frame, this.ground, band, 5, 1.5);
    this.addLine(pts.flatMap((p) => [p.x, p.y, p.z]), this.previewMat, true);
    return true;
  }

  // Rough numbers from the terrain on screen, while the cursor moves; the line's own come from the finest terrain.
  private measurePreview(d: Draft): DraftPreview | undefined {
    const index = d.active ?? d.selected?.f;
    const f = index !== undefined ? d.features[index] : undefined;
    if (!f || d.locked) return undefined;
    const coords = d.active === index && this.cursor ? [...f.coords, this.cursor] : f.coords;
    if (f.kind === 'line') {
      if (coords.length < 2) return undefined;
      const a = this.anchorAt(coords[0]);
      const b = this.anchorAt(coords[1]);
      if (!a || !b) return undefined;
      let maxHeight = 0;
      for (let k = 1; k < 48; k++) {
        const t = k / 48;
        this.v.copy(a).lerp(b, t);
        const g = this.ground(this.v.x, this.v.z);
        if (g !== null) maxHeight = Math.max(maxHeight, this.v.y - g);
      }
      return { length: Math.hypot(b.x - a.x, b.z - a.z), heightDiff: b.y - a.y, maxHeight };
    }
    if (f.kind !== 'path' || coords.length < 2) return undefined;
    const pts = drape(this.frame, this.ground, coords, 5, 0);
    let length = 0;
    let climb = 0;
    for (let i = 1; i < pts.length; i++) {
      length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      climb += Math.max(0, pts[i].y - pts[i - 1].y);
    }
    return { length, climb };
  }

  // Called every rendered frame: the pins follow the camera.
  place(camera: PerspectiveCamera, width: number, height: number) {
    for (const s of this.spots) {
      this.v.copy(s.at).project(camera);
      if (this.v.z > 1 || this.v.x < -1.2 || this.v.x > 1.2 || this.v.y < -1.2 || this.v.y > 1.2) {
        s.el.style.display = 'none';
        s.screen = undefined;
        continue;
      }
      const x = ((this.v.x + 1) / 2) * width;
      const y = ((1 - this.v.y) / 2) * height;
      s.screen = new Vector2(x, y);
      s.el.style.display = '';
      s.el.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  handleAt(x: number, y: number): DraftHandle | undefined {
    let best: { h: DraftHandle; d: number } | undefined;
    for (const s of this.spots) {
      if (!s.handle || !s.screen) continue;
      const head = s.pin ? Math.hypot(s.screen.x - x, s.screen.y - STEM_PX - HEAD_PX / 2 - y) : Infinity;
      const foot = Math.hypot(s.screen.x - x, s.screen.y - y);
      const dist = Math.min(head, foot);
      const limit = s.handle.mid ? MID_HIT_PX : HIT_PX;
      // A vertex wins over a midpoint at the same place.
      const score = dist + (s.handle.mid ? 4 : 0);
      if (dist < limit && (!best || score < best.d)) best = { h: { ...s.handle, grabY: head < foot ? s.screen.y - y : 0 }, d: score };
    }
    return best?.h;
  }

  dispose() {
    this.clear();
    this.root.remove();
    for (const m of this.materials) m.dispose();
    this.fillMat.dispose();
  }
}
