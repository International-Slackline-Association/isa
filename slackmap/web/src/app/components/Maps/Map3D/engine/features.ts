import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  ShapeUtils,
  Vector2,
  Vector3,
} from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

import type { Geometry, Position } from 'geojson';

import { appColors } from 'styles/theme/colors';

import { Frame } from './frame';
import { lat2gy, lon2gx } from './geo';

export const SAG = 0.025;
const SEGMENTS = 32;
// The terrain is coarser than a cliff edge: the highest ground near an anchor keeps the line from diving into the rock.
const ANCHOR_RADIUS_M = 3;
const LINE_RANGE_M = 40_000;
const LABEL_RANGE_M = 8_000;
const MAX_LABELS = 60;
const PICK_PX = 10;
// Large spots are drawn as outlines only: a filled mesh would need too many samples to follow the ridges.
const FILL_MAX_AREA_M2 = 2_000_000;

export const selectedColor = appColors.slackmapBlue;

export type LineData = { id: string; a: Position; b: Position; label?: string; lineType?: string; activeUntil?: number };
export type ShapeData = { id: string; geometry: Geometry; spotTypes?: string; activeUntil?: number };
export type FeatureData = { lines: LineData[]; spots: ShapeData[]; guides: ShapeData[] };
export type FeatureFilter = {
  display: string;
  lineType?: string;
  spotType?: string;
};
export type PickedFeature = { id: string; type: 'line' | 'spot' | 'guide' };

export type Ground = (lx: number, lz: number) => number | null;
type GroundInfo = { ground: Ground; zoom: () => number };

type LineObj = {
  data: LineData;
  sig: string;
  line?: Line2;
  shadow?: Line2;
  anchors?: Points;
  points: Vector3[];
  mid?: Vector3;
  label?: HTMLDivElement;
  occluded: boolean;
};

type ShapeObj = {
  data: ShapeData;
  type: 'spot' | 'guide';
  sig: string;
  group: Group;
  outlines: Vector3[][];
  rings: Position[][];
  point?: Vector3;
};

const isActive = (activeUntil: number | undefined, now: number) => (activeUntil ?? 0) > now;

const ringsOf = (g: Geometry): Position[][] =>
  g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map((p) => p[0]) : [];

const inRing = (ring: Position[], lon: number, lat: number) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

const segmentDistance = (p: Vector2, a: Vector2, b: Vector2) => {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len = abx * abx + aby * aby;
  const t = len > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / len)) : 0;
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
};

// Points along the path, every `step` metres or closer, set `lift` metres above the ground.
export const drape = (frame: Frame, ground: Ground, coords: Position[], step: number, lift: number) => {
  const out: Vector3[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const p = frame.toLocal(lon2gx(coords[i][0]), lat2gy(coords[i][1]), 0);
    const q = frame.toLocal(lon2gx(coords[i + 1][0]), lat2gy(coords[i + 1][1]), 0);
    const n = Math.max(1, Math.ceil(p.distanceTo(q) / step));
    for (let k = 0; k < n; k++) out.push(p.clone().lerp(q, k / n));
  }
  if (coords.length > 0) out.push(frame.toLocal(lon2gx(coords[coords.length - 1][0]), lat2gy(coords[coords.length - 1][1]), 0));
  for (const v of out) v.y = (ground(v.x, v.z) ?? 0) + lift;
  return out;
};

// The polygon's triangles, split until no edge is longer than `step`, each corner set on the ground.
export const drapedFill = (ground: Ground, ring: Vector3[], step: number) => {
  const contour = ring.slice(0, -1).map((v) => new Vector2(v.x, v.z));
  if (contour.length < 3) return null;
  const tris = ShapeUtils.triangulateShape(contour, []);
  const out: number[] = [];
  const split = (a: Vector2, b: Vector2, c: Vector2, depth: number) => {
    const ab = a.distanceTo(b);
    const bc = b.distanceTo(c);
    const ca = c.distanceTo(a);
    if (depth > 6 || Math.max(ab, bc, ca) <= step || out.length > 60_000) {
      for (const p of [a, b, c]) out.push(p.x, (ground(p.x, p.y) ?? 0) + 1, p.y);
      return;
    }
    const m1 = a.clone().add(b).multiplyScalar(0.5);
    const m2 = b.clone().add(c).multiplyScalar(0.5);
    const m3 = c.clone().add(a).multiplyScalar(0.5);
    split(a, m1, m3, depth + 1);
    split(m1, b, m2, depth + 1);
    split(m3, m2, c, depth + 1);
    split(m1, m2, m3, depth + 1);
  };
  for (const [i, j, k] of tris) split(contour[i], contour[j], contour[k], 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(out, 3));
  return g;
};

export class FeatureLayer {
  readonly group = new Group();
  private lines = new Map<string, LineObj>();
  private shapes = new Map<string, ShapeObj>();
  private data: FeatureData = { lines: [], spots: [], guides: [] };
  private filter: FeatureFilter = { display: 'all' };
  private selectedId?: string;
  private hoveredId?: string;
  private materials: LineMaterial[] = [];
  private lineMat: LineMaterial;
  private activeMat: LineMaterial;
  private selectedMat: LineMaterial;
  private hoverMat: LineMaterial;
  private shadowMat: LineMaterial;
  private spotLineMat: LineMaterial;
  private guideLineMat: LineMaterial;
  private spotFill: MeshBasicMaterial;
  private guideFill: MeshBasicMaterial;
  private activeFill: MeshBasicMaterial;
  private anchorMats: Record<'line' | 'active' | 'selected', PointsMaterial>;
  private guidePointMat: PointsMaterial;
  private v = new Vector3();

  constructor(
    private frame: Frame,
    private groundInfo: GroundInfo,
    private labelRoot: HTMLElement,
    private onLabelClick: (f: PickedFeature) => void,
  ) {
    const lm = (color: string, linewidth: number, extra: Partial<{ opacity: number; transparent: boolean }> = {}) => {
      const m = new LineMaterial({ color: new Color(color).getHex(), linewidth, worldUnits: false, ...extra });
      this.materials.push(m);
      return m;
    };
    this.lineMat = lm(appColors.lineStrokeColor, 3);
    this.activeMat = lm(appColors.activeColor, 3.5);
    this.selectedMat = lm(selectedColor, 5);
    this.hoverMat = lm(appColors.lineStrokeColor, 5);
    this.shadowMat = lm('#000000', 1.5, { transparent: true, opacity: 0.3 });
    this.spotLineMat = lm(appColors.spotFillColor, 2.5);
    this.guideLineMat = lm(appColors.guideFeaturesColor, 2.5);
    const fill = (color: string) =>
      new MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
    this.spotFill = fill(appColors.spotFillColor);
    this.guideFill = fill(appColors.guideFeaturesColor);
    this.activeFill = fill(appColors.activeColor);
    const pm = (color: string, size: number) => new PointsMaterial({ color, size, sizeAttenuation: false });
    this.anchorMats = { line: pm(appColors.lineStrokeColor, 7), active: pm(appColors.activeColor, 8), selected: pm(selectedColor, 9) };
    this.guidePointMat = pm(appColors.guideFeaturesColor, 12);
  }

  setResolution(w: number, h: number) {
    for (const m of this.materials) m.resolution.set(w, h);
  }

  setData(data: FeatureData) {
    this.data = data;
    this.clear();
  }

  setFilter(filter: FeatureFilter) {
    this.filter = filter;
    this.clear();
  }

  setSelected(id?: string) {
    if (id === this.selectedId) return;
    this.selectedId = id;
    this.restyle();
  }

  setHovered(id?: string) {
    if (id === this.hoveredId) return;
    this.hoveredId = id;
    this.restyle();
  }

  lineData(id: string) {
    return this.data.lines.find((l) => l.id === id);
  }

  shapeData(id: string) {
    return this.data.spots.find((s) => s.id === id) ?? this.data.guides.find((g) => g.id === id);
  }

  private visibleLines(now: number) {
    const { display, lineType } = this.filter;
    if (display !== 'all' && display !== 'line' && display !== 'active') return [];
    return this.data.lines.filter(
      (l) =>
        l.id !== undefined &&
        (!lineType || l.lineType === lineType.substring(0, 1)) &&
        (display !== 'active' || isActive(l.activeUntil, now)),
    );
  }

  private visibleShapes(now: number) {
    const { display, spotType } = this.filter;
    const spots =
      display === 'all' || display === 'spot' || display === 'active'
        ? this.data.spots.filter(
            (s) => (!spotType || (s.spotTypes ?? '').includes(spotType.substring(0, 1))) && (display !== 'active' || isActive(s.activeUntil, now)),
          )
        : [];
    const guides = display === 'all' || display === 'guide' ? this.data.guides : [];
    return [...spots.map((d) => ({ d, type: 'spot' as const })), ...guides.map((d) => ({ d, type: 'guide' as const }))];
  }

  private lineMaterial(o: LineObj, now: number) {
    if (o.data.id === this.selectedId) return this.selectedMat;
    if (o.data.id === this.hoveredId) return this.hoverMat;
    return isActive(o.data.activeUntil, now) ? this.activeMat : this.lineMat;
  }

  private restyle() {
    const now = Date.now() / 1000;
    for (const o of this.lines.values()) {
      if (o.line) o.line.material = this.lineMaterial(o, now);
      if (o.anchors) {
        o.anchors.material =
          o.data.id === this.selectedId ? this.anchorMats.selected : isActive(o.data.activeUntil, now) ? this.anchorMats.active : this.anchorMats.line;
      }
      o.label?.classList.toggle('selected', o.data.id === this.selectedId);
    }
    for (const o of this.shapes.values()) {
      for (const child of o.group.children) {
        if (child instanceof Line2) {
          child.material = o.data.id === this.selectedId ? this.selectedMat : o.type === 'spot' ? this.spotLineMat : this.guideLineMat;
        }
      }
    }
  }

  private clear() {
    for (const o of this.lines.values()) this.disposeLine(o);
    this.lines.clear();
    for (const o of this.shapes.values()) this.disposeShape(o);
    this.shapes.clear();
  }

  private disposeLine(o: LineObj) {
    for (const obj of [o.line, o.shadow, o.anchors]) {
      if (!obj) continue;
      this.group.remove(obj);
      obj.geometry.dispose();
    }
    o.label?.remove();
  }

  private disposeShape(o: ShapeObj) {
    this.group.remove(o.group);
    o.group.traverse((c) => {
      if (c instanceof Mesh || c instanceof Line2 || c instanceof Points) c.geometry.dispose();
    });
  }

  private groundMax(p: Vector3) {
    const { ground } = this.groundInfo;
    let best: number | null = null;
    for (let i = 0; i <= 8; i++) {
      const r = i === 0 ? 0 : ANCHOR_RADIUS_M;
      const a = (i * Math.PI) / 4;
      const h = ground(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
      if (h === null) return null;
      best = best === null ? h : Math.max(best, h);
    }
    return best;
  }

  // Lines and shapes near the camera are built, and rebuilt when the terrain under them refines.
  // Returns whether anything changed.
  update(camera: PerspectiveCamera, now: number) {
    let changed = false;
    const centre = camera.position;
    const near = (p: Vector3, range: number) => Math.hypot(p.x - centre.x, p.z - centre.z) < range;
    const keepLines = new Set<string>();
    for (const l of this.visibleLines(now)) {
      const a = this.frame.toLocal(lon2gx(l.a[0]), lat2gy(l.a[1]), 0);
      const b = this.frame.toLocal(lon2gx(l.b[0]), lat2gy(l.b[1]), 0);
      if (!near(a, LINE_RANGE_M) && !near(b, LINE_RANGE_M)) continue;
      keepLines.add(l.id);
      let o = this.lines.get(l.id);
      if (!o) {
        o = { data: l, sig: '', points: [], occluded: false };
        this.lines.set(l.id, o);
      }
      const ha = this.groundMax(a);
      const za = this.groundInfo.zoom();
      const hb = this.groundMax(b);
      const zb = this.groundInfo.zoom();
      if (ha === null || hb === null) continue;
      const sig = `${this.frame.gen}|${za},${zb}`;
      if (sig === o.sig) continue;
      o.sig = sig;
      a.y = ha + 1;
      b.y = hb + 1;
      this.buildLine(o, a, b, now);
      changed = true;
    }
    for (const [id, o] of this.lines) {
      if (!keepLines.has(id)) {
        this.disposeLine(o);
        this.lines.delete(id);
        changed = true;
      }
    }

    const keepShapes = new Set<string>();
    for (const { d, type } of this.visibleShapes(now)) {
      const first = firstPosition(d.geometry);
      if (!first) continue;
      const p = this.frame.toLocal(lon2gx(first[0]), lat2gy(first[1]), 0);
      if (!near(p, LINE_RANGE_M)) continue;
      keepShapes.add(d.id);
      let o = this.shapes.get(d.id);
      if (!o) {
        o = { data: d, type, sig: '', group: new Group(), outlines: [], rings: ringsOf(d.geometry) };
        this.shapes.set(d.id, o);
        this.group.add(o.group);
      }
      if (this.groundInfo.ground(p.x, p.z) === null) continue;
      const sig = `${this.frame.gen}|${this.groundInfo.zoom()}`;
      if (sig === o.sig) continue;
      o.sig = sig;
      this.buildShape(o, now);
      changed = true;
    }
    for (const [id, o] of this.shapes) {
      if (!keepShapes.has(id)) {
        this.disposeShape(o);
        this.shapes.delete(id);
        changed = true;
      }
    }
    return this.updateLabels(camera) || changed;
  }

  private buildLine(o: LineObj, a: Vector3, b: Vector3, now: number) {
    for (const obj of [o.line, o.shadow, o.anchors]) {
      if (!obj) continue;
      this.group.remove(obj);
      obj.geometry.dispose();
    }
    const L = a.distanceTo(b);
    const pts: Vector3[] = [];
    for (let k = 0; k <= SEGMENTS; k++) {
      const t = k / SEGMENTS;
      const v = a.clone().lerp(b, t);
      v.y -= SAG * L * 4 * t * (1 - t);
      pts.push(v);
    }
    o.points = pts;
    o.mid = pts[SEGMENTS / 2];
    const g = new LineGeometry();
    g.setPositions(pts.flatMap((v) => [v.x, v.y, v.z]));
    o.line = new Line2(g, this.lineMaterial(o, now));
    o.line.computeLineDistances();
    const shadow: number[] = [];
    for (let k = 0; k <= 16; k++) {
      const v = a.clone().lerp(b, k / 16);
      const h = this.groundInfo.ground(v.x, v.z);
      shadow.push(v.x, (h ?? v.y) + 0.5, v.z);
    }
    const sg = new LineGeometry();
    sg.setPositions(shadow);
    o.shadow = new Line2(sg, this.shadowMat);
    const ag = new BufferGeometry();
    ag.setAttribute('position', new Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z], 3));
    o.anchors = new Points(ag, o.data.id === this.selectedId ? this.anchorMats.selected : isActive(o.data.activeUntil, now) ? this.anchorMats.active : this.anchorMats.line);
    this.group.add(o.shadow, o.line, o.anchors);
    if (!o.label && o.data.label) {
      const el = document.createElement('div');
      el.className = 'map3d-label';
      el.textContent = `${Math.round(parseFloat(o.data.label))} m`;
      el.onclick = () => this.onLabelClick({ id: o.data.id, type: 'line' });
      el.style.display = 'none';
      this.labelRoot.appendChild(el);
      o.label = el;
    }
    o.label?.classList.toggle('selected', o.data.id === this.selectedId);
  }

  private buildShape(o: ShapeObj, now: number) {
    o.group.traverse((c) => {
      if (c instanceof Mesh || c instanceof Line2 || c instanceof Points) c.geometry.dispose();
    });
    o.group.clear();
    o.outlines = [];
    const g = o.data.geometry;
    const lineMat = o.data.id === this.selectedId ? this.selectedMat : o.type === 'spot' ? this.spotLineMat : this.guideLineMat;
    if (g.type === 'Point') {
      const p = this.frame.toLocal(lon2gx(g.coordinates[0]), lat2gy(g.coordinates[1]), 0);
      p.y = (this.groundInfo.ground(p.x, p.z) ?? 0) + 3;
      o.point = p;
      const pg = new BufferGeometry();
      pg.setAttribute('position', new Float32BufferAttribute([p.x, p.y, p.z], 3));
      o.group.add(new Points(pg, this.guidePointMat));
      return;
    }
    if (g.type === 'LineString') {
      const pts = drape(this.frame, this.groundInfo.ground, g.coordinates, 5, 1);
      o.outlines.push(pts);
      const lg = new LineGeometry();
      lg.setPositions(pts.flatMap((v) => [v.x, v.y, v.z]));
      o.group.add(new Line2(lg, lineMat));
      return;
    }
    for (const ring of o.rings) {
      const flat = ring.map((c) => this.frame.toLocal(lon2gx(c[0]), lat2gy(c[1]), 0));
      const area = Math.abs(ShapeUtils.area(flat.map((v) => new Vector2(v.x, v.z))));
      const step = Math.max(4, Math.sqrt(area) / 16);
      const outline = drape(this.frame, this.groundInfo.ground, ring, step, 1.2);
      o.outlines.push(outline);
      const lg = new LineGeometry();
      lg.setPositions(outline.flatMap((v) => [v.x, v.y, v.z]));
      o.group.add(new Line2(lg, lineMat));
      if (area > FILL_MAX_AREA_M2) continue;
      const fill = drapedFill(this.groundInfo.ground, flat, step);
      if (fill) {
        const mat = o.type === 'guide' ? this.guideFill : isActive(o.data.activeUntil, now) ? this.activeFill : this.spotFill;
        o.group.add(new Mesh(fill, mat));
      }
    }
  }

  private updateLabels(camera: PerspectiveCamera) {
    const { ground } = this.groundInfo;
    let changed = false;
    const withLabels = [...this.lines.values()]
      .filter((o) => o.label && o.mid)
      .map((o) => ({ o, d: o.mid!.distanceTo(camera.position) }))
      .sort((x, y) => x.d - y.d);
    withLabels.forEach(({ o, d }, i) => {
      if (i >= MAX_LABELS || d > LABEL_RANGE_M) {
        changed ||= !o.occluded;
        o.occluded = true;
        return;
      }
      let occluded = false;
      for (let k = 1; k < 24 && !occluded; k++) {
        this.v.copy(camera.position).lerp(o.mid!, k / 24);
        const h = ground(this.v.x, this.v.z);
        if (h !== null && h > this.v.y + 2) occluded = true;
      }
      changed ||= o.occluded !== occluded;
      o.occluded = occluded;
    });
    return changed;
  }

  // Called every rendered frame: the labels follow the camera.
  placeLabels(camera: PerspectiveCamera, width: number, height: number) {
    for (const o of this.lines.values()) {
      if (!o.label || !o.mid) continue;
      if (o.occluded && o.data.id !== this.selectedId) {
        o.label.style.display = 'none';
        continue;
      }
      this.v.copy(o.mid).project(camera);
      if (this.v.z > 1 || this.v.x < -1.1 || this.v.x > 1.1 || this.v.y < -1.1 || this.v.y > 1.1) {
        o.label.style.display = 'none';
        continue;
      }
      o.label.style.display = '';
      o.label.style.transform = `translate(${((this.v.x + 1) / 2) * width}px, ${((1 - this.v.y) / 2) * height}px) translate(-50%, -150%)`;
    }
  }

  // Lines before spots: a line inside a spot stays reachable.
  pick(camera: PerspectiveCamera, x: number, y: number, width: number, height: number, groundPoint: () => [number, number] | null): PickedFeature | undefined {
    const p = new Vector2(x, y);
    const toScreen = (v: Vector3) => {
      this.v.copy(v).project(camera);
      if (this.v.z > 1) return null;
      return new Vector2(((this.v.x + 1) / 2) * width, ((1 - this.v.y) / 2) * height);
    };
    const nearest = (polylines: Iterable<{ id: string; type: PickedFeature['type']; pts: Vector3[] }>) => {
      let best: { f: PickedFeature; d: number } | undefined;
      for (const { id, type, pts } of polylines) {
        let prev: Vector2 | null = null;
        for (const v of pts) {
          const s = toScreen(v);
          if (s && prev) {
            const d = segmentDistance(p, prev, s);
            if (d < PICK_PX && (!best || d < best.d)) best = { f: { id, type }, d };
          }
          prev = s;
        }
      }
      return best?.f;
    };
    const line = nearest([...this.lines.values()].filter((o) => o.line).map((o) => ({ id: o.data.id, type: 'line' as const, pts: o.points })));
    if (line) return line;
    const guideLines = [...this.shapes.values()]
      .filter((o) => o.data.geometry.type === 'LineString' || o.point)
      .map((o) => ({ id: o.data.id, type: o.type, pts: o.point ? [o.point, o.point.clone().add(new Vector3(0.01, 0, 0))] : o.outlines[0] }));
    const guide = nearest(guideLines);
    if (guide) return guide;
    const at = groundPoint();
    if (!at) return undefined;
    for (const o of this.shapes.values()) {
      if (o.rings.some((r) => inRing(r, at[0], at[1]))) return { id: o.data.id, type: o.type };
    }
    return undefined;
  }

  pickLine(camera: PerspectiveCamera, x: number, y: number, width: number, height: number) {
    const f = this.pick(camera, x, y, width, height, () => null);
    return f?.type === 'line' ? f.id : undefined;
  }

  dispose() {
    this.clear();
    for (const m of this.materials) m.dispose();
    for (const m of [this.spotFill, this.guideFill, this.activeFill, this.guidePointMat, ...Object.values(this.anchorMats)]) m.dispose();
  }
}

const firstPosition = (g: Geometry): Position | undefined => {
  switch (g.type) {
    case 'Point':
      return g.coordinates;
    case 'LineString':
      return g.coordinates[0];
    case 'Polygon':
      return g.coordinates[0]?.[0];
    case 'MultiPolygon':
      return g.coordinates[0]?.[0]?.[0];
    default:
      return undefined;
  }
};
