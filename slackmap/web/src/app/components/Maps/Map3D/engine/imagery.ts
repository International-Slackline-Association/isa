import { MAPBOX_TOKEN } from '../../constants';
import { C, gx2lon, gy2lat } from './geo';

export type ImagerySourceId = 'swisstopo' | 'ign' | 'mapbox';

type ImagerySource = {
  id: ImagerySourceId;
  minZoom: number;
  maxZoom: number;
  url: (z: number, x: number, y: number) => string;
  covers: (west: number, south: number, east: number, north: number) => boolean;
};

const switzerland: [number, number][] = [
  [7.6, 47.56], [7.95, 47.55], [8.25, 47.6], [8.55, 47.6], [8.65, 47.66], [8.85, 47.65], [9.15, 47.63],
  [9.5, 47.47], [9.62, 47.4], [9.48, 47.25], [9.48, 47.08], [9.6, 47.04], [9.85, 46.98], [10.1, 46.88],
  [10.38, 46.86], [10.44, 46.62], [10.2, 46.62], [10.05, 46.58], [10.02, 46.45], [10.12, 46.4],
  [10.12, 46.26], [10.05, 46.33], [9.98, 46.38], [9.7, 46.33], [9.52, 46.34], [9.33, 46.5], [9.25, 46.35],
  [9.2, 46.2], [9.05, 46.0], [9.03, 45.88], [8.93, 45.86], [8.85, 45.95], [8.8, 46.02], [8.71, 46.12],
  [8.55, 46.17], [8.45, 46.25], [8.45, 46.4], [8.38, 46.47], [8.25, 46.36], [8.1, 46.22], [7.95, 46.05],
  [7.86, 45.93], [7.66, 45.98], [7.45, 45.95], [7.17, 45.87], [7.04, 45.92], [6.95, 46.05], [6.85, 46.15],
  [6.8, 46.3], [6.8, 46.38], [6.7, 46.46], [6.4, 46.43], [6.22, 46.28], [6.18, 46.18], [6.05, 46.16],
  [5.98, 46.18], [6.08, 46.25], [6.07, 46.46], [6.13, 46.55], [6.45, 46.8], [6.62, 46.92], [6.75, 47.03],
  [6.95, 47.2], [7.0, 47.4], [7.05, 47.47], [7.18, 47.46], [7.42, 47.43], [7.55, 47.48],
];

// Mainland France and Corsica, simplified; kept inside the coast too, since IGN serves blank white tiles over the sea.
const france: [number, number][] = [
  [2.52, 51.06], [2.55, 50.9], [2.68, 50.76], [2.88, 50.67], [3.1, 50.75], [3.18, 50.67], [3.24, 50.55], [3.43, 50.45],
  [3.62, 50.38], [3.72, 50.3], [3.95, 50.3], [4.08, 50.25], [4.1, 50.15], [4.1, 50.0], [4.35, 49.92], [4.5, 49.9],
  [4.7, 49.83], [4.95, 49.75], [5.2, 49.66], [5.4, 49.53], [5.6, 49.46], [5.85, 49.48], [6.05, 49.43], [6.25, 49.44],
  [6.37, 49.42], [6.52, 49.35], [6.62, 49.18], [6.75, 49.13], [6.88, 49.13], [7.04, 49.09], [7.2, 49.09],
  [7.45, 49.12], [7.65, 49.03], [7.95, 49.02], [8.15, 48.95], [8.08, 48.85], [7.97, 48.75], [7.75, 48.55],
  [7.63, 48.3], [7.55, 48.12], [7.52, 47.9], [7.47, 47.73], [7.52, 47.6], [7.42, 47.53], [7.25, 47.53], [7.05, 47.55],
  [6.95, 47.48], [6.85, 47.38], [6.82, 47.28], [6.6, 47.05], [6.43, 46.97], [6.34, 46.86], [6.08, 46.6], [6.02, 46.46],
  [6.0, 46.3], [5.93, 46.2], [5.93, 46.12], [6.08, 46.11], [6.17, 46.12], [6.27, 46.18], [6.31, 46.27], [6.36, 46.31],
  [6.6, 46.37], [6.76, 46.36], [6.76, 46.27], [6.78, 46.15], [6.88, 46.05], [6.96, 45.95], [6.84, 45.85],
  [6.74, 45.77], [6.8, 45.66], [6.95, 45.5], [7.08, 45.38], [6.93, 45.22], [6.66, 45.16], [6.57, 45.06], [6.69, 44.92],
  [6.95, 44.78], [6.88, 44.6], [6.82, 44.44], [6.92, 44.3], [7.18, 44.14], [7.42, 44.08], [7.58, 44.08], [7.6, 44.03],
  [7.5, 43.92], [7.48, 43.8], [7.3, 43.72], [7.2, 43.68], [7.1, 43.6], [6.95, 43.57], [6.8, 43.45], [6.68, 43.38],
  [6.52, 43.25], [6.38, 43.19], [6.15, 43.15], [5.95, 43.15], [5.8, 43.15], [5.6, 43.21], [5.4, 43.26], [5.39, 43.32],
  [5.35, 43.42], [5.0, 43.47], [4.7, 43.5], [4.4, 43.5], [4.15, 43.58], [3.9, 43.56], [3.7, 43.45], [3.45, 43.32],
  [3.2, 43.24], [2.98, 43.05], [2.95, 42.85], [3.0, 42.7], [3.03, 42.52], [3.1, 42.46], [2.87, 42.49], [2.55, 42.41],
  [2.2, 42.45], [2.1, 42.47], [2.0, 42.5], [1.9, 42.55], [1.8, 42.6], [1.7, 42.68], [1.4, 42.7], [1.2, 42.75],
  [1.0, 42.84], [0.75, 42.9], [0.6, 42.83], [0.45, 42.75], [0.0, 42.71], [-0.3, 42.89], [-0.45, 42.85], [-0.6, 42.88],
  [-0.8, 43.0], [-1.0, 43.04], [-1.24, 43.15], [-1.35, 43.25], [-1.45, 43.33], [-1.5, 43.34], [-1.62, 43.34],
  [-1.74, 43.37], [-1.57, 43.42], [-1.49, 43.52], [-1.4, 43.68], [-1.34, 43.85], [-1.25, 44.2], [-1.2, 44.45],
  [-1.1, 44.6], [-0.95, 44.68], [-1.12, 44.85], [-1.12, 45.1], [-1.1, 45.3], [-1.08, 45.45], [-0.9, 45.3],
  [-0.78, 45.15], [-0.62, 45.02], [-0.55, 45.0], [-0.6, 45.15], [-0.68, 45.35], [-0.78, 45.52], [-1.0, 45.66],
  [-1.05, 45.78], [-1.0, 45.9], [-1.05, 46.1], [-1.1, 46.2], [-1.0, 46.3], [-1.3, 46.38], [-1.6, 46.48],
  [-1.83, 46.65], [-2.0, 46.85], [-1.95, 46.98], [-2.05, 47.15], [-2.08, 47.22], [-2.15, 47.32], [-2.42, 47.34],
  [-2.42, 47.47], [-2.6, 47.62], [-2.8, 47.7], [-3.1, 47.65], [-3.3, 47.82], [-3.6, 47.83], [-3.9, 47.92],
  [-4.2, 47.93], [-4.3, 48.0], [-4.15, 48.2], [-4.25, 48.42], [-4.55, 48.42], [-4.7, 48.45], [-4.55, 48.56],
  [-4.2, 48.61], [-3.95, 48.62], [-3.83, 48.56], [-3.6, 48.64], [-3.42, 48.75], [-3.1, 48.74], [-2.82, 48.56],
  [-2.75, 48.48], [-2.5, 48.56], [-2.3, 48.6], [-2.05, 48.58], [-1.9, 48.62], [-1.75, 48.58], [-1.5, 48.58],
  [-1.35, 48.65], [-1.5, 48.8], [-1.52, 49.1], [-1.72, 49.4], [-1.8, 49.62], [-1.6, 49.61], [-1.3, 49.64],
  [-1.3, 49.5], [-1.25, 49.35], [-1.05, 49.35], [-0.5, 49.31], [-0.25, 49.26], [0.05, 49.3], [0.25, 49.38],
  [0.45, 49.4], [0.48, 49.5], [0.2, 49.55], [0.3, 49.72], [0.75, 49.84], [1.1, 49.9], [1.4, 50.03], [1.65, 50.15],
  [1.68, 50.3], [1.65, 50.5], [1.65, 50.72], [1.68, 50.85], [1.9, 50.93], [2.15, 50.97], [2.4, 51.02],
];
const corsica: [number, number][] = [
  [9.4, 42.95], [9.43, 42.7], [9.48, 42.5], [9.4, 42.1], [9.32, 41.75], [9.2, 41.5], [9.12, 41.45], [9.0, 41.75],
  [8.85, 41.97], [8.68, 42.15], [8.75, 42.3], [8.8, 42.55], [8.95, 42.6], [9.25, 42.66], [9.35, 42.68], [9.38, 42.85],
];

const inside = (poly: [number, number][], lon: number, lat: number) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

// A tile uses a source only when it lies wholly inside the source's coverage, so no tile shows its blank edge.
const coveredBy = (poly: [number, number][]) => (west: number, south: number, east: number, north: number) => {
  for (let i = 0; i <= 2; i++) {
    for (let j = 0; j <= 2; j++) {
      if (!inside(poly, west + ((east - west) * i) / 2, south + ((north - south) * j) / 2)) return false;
    }
  }
  return true;
};

// Open national photos where they exist; Mapbox satellite everywhere else.
const sources: ImagerySource[] = [
  {
    id: 'swisstopo',
    minZoom: 12,
    maxZoom: 20,
    url: (z, x, y) => `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/${z}/${x}/${y}.jpeg`,
    covers: coveredBy(switzerland),
  },
  {
    id: 'ign',
    minZoom: 12,
    maxZoom: 19,
    url: (z, x, y) =>
      `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}&FORMAT=image/jpeg`,
    covers: (west, south, east, north) => coveredBy(france)(west, south, east, north) || coveredBy(corsica)(west, south, east, north),
  },
];
const fallback: ImagerySource = {
  id: 'mapbox',
  minZoom: 0,
  maxZoom: 19,
  url: (z, x, y) => `https://api.mapbox.com/v4/mapbox.satellite/${z}/${x}/${y}.jpg90?access_token=${MAPBOX_TOKEN}`,
  covers: () => true,
};

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

type Shared = { p: Promise<ImageBitmap>; ctrl: AbortController; refs: number; done: boolean };
const cache = new Map<string, Shared>();
const CACHE_MAX = 160;

const sharedImage = (url: string) => {
  let e = cache.get(url);
  if (e) {
    cache.delete(url);
    cache.set(url, e);
  } else {
    const ctrl = new AbortController();
    const entry: Shared = {
      ctrl,
      refs: 0,
      done: false,
      p: fetch(url, { signal: ctrl.signal })
        .then((r) => {
          if (!r.ok) throw new HttpError(r.status);
          return r.blob();
        })
        .then((b) => createImageBitmap(b))
        .finally(() => {
          entry.done = true;
        }),
    };
    entry.p.catch(() => {});
    cache.set(url, entry);
    e = entry;
    for (const [u, v] of cache) {
      if (cache.size <= CACHE_MAX) break;
      if (v.done) cache.delete(u);
    }
  }
  const shared = e;
  shared.refs++;
  let released = false;
  return {
    p: shared.p,
    release() {
      if (released) return;
      released = true;
      if (--shared.refs === 0 && !shared.done) {
        shared.ctrl.abort();
        cache.delete(url);
      }
    },
  };
};

export type Imagery = { bmp: ImageBitmap; dz: number; source: ImagerySourceId };

// Above a source's finest zoom, or where a tile is missing, the parent tile is shown enlarged.
export const loadImagery = (z: number, x: number, y: number) => {
  const releases: (() => void)[] = [];
  const get = (url: string) => {
    const h = sharedImage(url);
    releases.push(h.release);
    return h.p;
  };
  const size = C / 2 ** z;
  const west = gx2lon(x * size);
  const east = gx2lon((x + 1) * size);
  const north = gy2lat(y * size);
  const south = gy2lat((y + 1) * size);
  const p = (async (): Promise<Imagery | null> => {
    const chosen = [...sources.filter((s) => z >= s.minZoom && s.covers(west, south, east, north)), fallback];
    for (const source of chosen) {
      for (let dz = Math.max(0, z - source.maxZoom); dz <= 4 && dz <= z; dz++) {
        try {
          return { bmp: await get(source.url(z - dz, x >> dz, y >> dz)), dz, source: source.id };
        } catch (e) {
          if ((e as Error).name === 'AbortError') throw e;
          if (!(e instanceof HttpError && e.status === 404)) break;
        }
      }
    }
    return null;
  })();
  return { p, release: () => releases.forEach((f) => f()) };
};
