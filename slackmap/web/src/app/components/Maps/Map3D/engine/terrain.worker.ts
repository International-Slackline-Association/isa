import { C } from './geo';
import { HIGHER_GROUND_RADIUS_M, measureOnGrid, MeasureResult } from '../measure/measureOnGrid';

const ctx = self as unknown as {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent) => void) | null;
};

// Mapterhorn's finest zoom; above a region's finest zoom a tile is missing (404).
const TERRAIN_MAX_ZOOM = 17;
const TILE_PX = 512;
const CACHE_MAX = 48;
const MEASURE_MAX_TILES = 32;

type Heights = { h: Float32Array; w: number };
let baseUrl = '';
let bytes = 0;
const cache = new Map<string, Heights | null>();
const inflight = new Map<string, { p: Promise<Heights | null>; ctrl: AbortController; refs: Set<number> }>();
const jobs = new Map<number, { key: string | null; cancelled: boolean }>();

const cacheGet = (k: string) => {
  if (!cache.has(k)) return undefined;
  const v = cache.get(k)!;
  cache.delete(k);
  cache.set(k, v);
  return v;
};
const cachePut = (k: string, v: Heights | null) => {
  cache.set(k, v);
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
};

const decode = async (blob: Blob): Promise<Heights> => {
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const w = bmp.width;
  const canvas = new OffscreenCanvas(w, bmp.height);
  const c2d = canvas.getContext('2d', { willReadFrequently: true })!;
  c2d.drawImage(bmp, 0, 0);
  bmp.close();
  const px = c2d.getImageData(0, 0, w, w).data;
  const h = new Float32Array(w * w);
  for (let i = 0; i < h.length; i++) {
    const v = px[i * 4] * 256 + px[i * 4 + 1] + px[i * 4 + 2] / 256 - 32768;
    // Nodata (sea, holes) decodes to about -32768.
    h[i] = v < -1000 ? 0 : v;
  }
  return { h, w };
};

const load = (key: string, id: number) => {
  let e = inflight.get(key);
  if (!e) {
    const ctrl = new AbortController();
    const entry = {
      ctrl,
      refs: new Set<number>(),
      p: fetch(`${baseUrl}/${key}.webp`, { signal: ctrl.signal })
        .then(async (r) => {
          if (r.status === 404) return null;
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const b = await r.blob();
          bytes += b.size;
          return decode(b);
        })
        .then((v) => {
          cachePut(key, v);
          return v;
        })
        .finally(() => {
          if (inflight.get(key) === entry) inflight.delete(key);
        }),
    };
    inflight.set(key, entry);
    e = entry;
  }
  e.refs.add(id);
  const job = jobs.get(id);
  if (job) job.key = key;
  return e.p;
};

const cancel = (id: number) => {
  const j = jobs.get(id);
  if (!j) return;
  j.cancelled = true;
  jobs.delete(id);
  const e = j.key ? inflight.get(j.key) : undefined;
  if (e) {
    e.refs.delete(id);
    if (e.refs.size === 0) {
      e.ctrl.abort();
      inflight.delete(j.key!);
    }
  }
};

const getTile = async (key: string, id: number) => {
  const v = cacheGet(key);
  return v === undefined ? load(key, id) : v;
};

const tileJob = async (m: { id: number; z: number; x: number; y: number; seg: number }) => {
  const { id, z, x, y, seg } = m;
  jobs.set(id, { key: null, cancelled: false });
  const want = Math.max(0, Math.min(z - 2, TERRAIN_MAX_ZOOM));
  let tz = want;
  let t: (Heights & { sx: number; sy: number }) | null = null;
  while (!t) {
    const sx = x >> (z - tz);
    const sy = y >> (z - tz);
    const v = await getTile(`${tz}/${sx}/${sy}`, id);
    if (!jobs.has(id)) return;
    if (v) t = { ...v, sx, sy };
    else if (tz === 0) throw new Error('no terrain');
    else tz--;
  }
  jobs.delete(id);

  const { h, w: W } = t;
  const n = 1 << (z - tz);
  const win = W / n;
  const ox = (x - t.sx * n) * win;
  const oy = (y - t.sy * n) * win;
  const size = C / 2 ** z;
  const mpp = size / win;
  const sample = (px: number, py: number) => {
    const u = Math.min(W - 1, Math.max(0, px - 0.5));
    const v = Math.min(W - 1, Math.max(0, py - 0.5));
    const u0 = Math.min(W - 2, Math.floor(u));
    const v0 = Math.min(W - 2, Math.floor(v));
    const fu = u - u0;
    const fv = v - v0;
    const i = v0 * W + u0;
    return h[i] * (1 - fu) * (1 - fv) + h[i + 1] * fu * (1 - fv) + h[i + W] * (1 - fu) * fv + h[i + W + 1] * fu * fv;
  };
  const N = seg + 1;
  const verts = N * N + 4 * N;
  const pos = new Float32Array(verts * 3);
  const nor = new Float32Array(verts * 3);
  const uv = new Float32Array(verts * 2);
  const d = win / seg;
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const px = ox + (i / seg) * win;
      const py = oy + (j / seg) * win;
      const hh = sample(px, py);
      pos[k * 3] = (i / seg - 0.5) * size;
      pos[k * 3 + 1] = hh;
      pos[k * 3 + 2] = (j / seg - 0.5) * size;
      const dx = (sample(px + d, py) - sample(px - d, py)) / (2 * d * mpp);
      const dz = (sample(px, py + d) - sample(px, py - d)) / (2 * d * mpp);
      const l = Math.hypot(dx, 1, dz);
      nor[k * 3] = -dx / l;
      nor[k * 3 + 1] = 1 / l;
      nor[k * 3 + 2] = -dz / l;
      uv[k * 2] = i / seg;
      uv[k * 2 + 1] = j / seg;
      if (hh < min) min = hh;
      if (hh > max) max = hh;
    }
  }
  // Skirts: a copy of each edge row, dropped, so LOD seams show no gaps.
  const drop = Math.max(4, size * 0.04);
  const edges = [(k: number) => k, (k: number) => seg * N + k, (k: number) => k * N, (k: number) => k * N + seg];
  edges.forEach((e, ei) => {
    for (let k = 0; k < N; k++) {
      const s = e(k);
      const o = N * N + ei * N + k;
      pos[o * 3] = pos[s * 3];
      pos[o * 3 + 1] = pos[s * 3 + 1] - drop;
      pos[o * 3 + 2] = pos[s * 3 + 2];
      nor[o * 3] = nor[s * 3];
      nor[o * 3 + 1] = nor[s * 3 + 1];
      nor[o * 3 + 2] = nor[s * 3 + 2];
      uv[o * 2] = uv[s * 2];
      uv[o * 2 + 1] = uv[s * 2 + 1];
    }
  });
  ctx.postMessage({ id, ok: true, pos, nor, uv, min, max, tz, terminal: tz < want, bytes }, [pos.buffer, nor.buffer, uv.buffer]);
};

const tileXY = (lon: number, lat: number, z: number) => {
  const n = 2 ** z;
  return [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n];
};

const measureJob = async (m: { id: number; anchors: number[][] }): Promise<MeasureResult> => {
  const { id, anchors } = m;
  jobs.set(id, { key: null, cancelled: false });
  const radiusTiles = (z: number) => (HIGHER_GROUND_RADIUS_M * 2 ** z) / (C * Math.cos((anchors[0][1] * Math.PI) / 180));
  for (let z = TERRAIN_MAX_ZOOM; z >= 0; z--) {
    const keys = new Set<string>();
    const [a, b] = anchors.map(([lon, lat]) => tileXY(lon, lat, z));
    // Every tile the line passes through, column by column: sampling along it can miss a tile it only clips.
    for (let x = Math.floor(Math.min(a[0], b[0])); x <= Math.floor(Math.max(a[0], b[0])); x++) {
      const dx = b[0] - a[0];
      const [t0, t1] = dx === 0 ? [0, 1] : [(x - a[0]) / dx, (x + 1 - a[0]) / dx].map((t) => Math.min(1, Math.max(0, t)));
      const [y0, y1] = [a[1] + (b[1] - a[1]) * t0, a[1] + (b[1] - a[1]) * t1];
      for (let y = Math.floor(Math.min(y0, y1)); y <= Math.floor(Math.max(y0, y1)); y++) keys.add(`${x}/${y}`);
    }
    const pad = radiusTiles(z);
    for (const [x, y] of [a, b]) {
      for (const dx of [-pad, pad]) for (const dy of [-pad, pad]) keys.add(`${Math.floor(x + dx)}/${Math.floor(y + dy)}`);
    }
    if (keys.size > MEASURE_MAX_TILES) continue;
    const list = [...keys];
    const tiles = await Promise.all(list.map((k) => getTile(`${z}/${k}`, id)));
    if (tiles.some((t) => t === null)) continue;
    const byKey = new Map(list.map((k, i) => [k, tiles[i]!]));
    const heightAt = (lon: number, lat: number) => {
      const [fx, fy] = tileXY(lon, lat, z);
      const x = Math.floor(fx);
      const y = Math.floor(fy);
      const t = byKey.get(`${x}/${y}`);
      if (!t) throw new Error(`terrain tile ${z}/${x}/${y} not loaded`);
      const W = t.w;
      const u = Math.min(W - 1, Math.max(0, (fx - x) * W - 0.5));
      const v = Math.min(W - 1, Math.max(0, (fy - y) * W - 0.5));
      const u0 = Math.min(W - 2, Math.floor(u));
      const v0 = Math.min(W - 2, Math.floor(v));
      const fu = u - u0;
      const fv = v - v0;
      const i = v0 * W + u0;
      const h = t.h;
      return h[i] * (1 - fu) * (1 - fv) + h[i + 1] * fu * (1 - fv) + h[i + W] * (1 - fu) * fv + h[i + W + 1] * fu * fv;
    };
    const resolution = (C * Math.cos((anchors[0][1] * Math.PI) / 180)) / 2 ** z / TILE_PX;
    const result = measureOnGrid(anchors, heightAt, resolution);
    jobs.delete(id);
    return result;
  }
  throw new Error('no terrain for the line');
};

ctx.onmessage = ({ data }) => {
  if (data.type === 'init') {
    baseUrl = data.baseUrl;
    return;
  }
  if (data.type === 'cancel') {
    cancel(data.id);
    return;
  }
  const run = data.type === 'measure' ? measureJob(data).then((estimate) => ctx.postMessage({ id: data.id, ok: true, estimate })) : tileJob(data);
  run.catch((e) => {
    const j = jobs.get(data.id);
    jobs.delete(data.id);
    if (j && !j.cancelled) ctx.postMessage({ id: data.id, ok: false, err: String(e), bytes });
  });
};
