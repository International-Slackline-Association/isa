import sharp from 'sharp';
import { FeatureCollection, LineString } from 'geojson';

import { db } from '../../db';
import { DDBLineDetailTypes } from '../../db/entities/line/details/types';
import { LineTerrainEstimate, isEstimateOfAnchors } from '../../db/entities/line/terrainEstimate';
import { logger } from '../../logger';

// Mapterhorn's tiles: 512 px Terrarium WebP, finest at zoom 17, missing (404) above a region's finest zoom.
const C = 40075016.686;
const TILE_PX = 512;
const MAX_ZOOM = 17;
const MAX_TILES = 32;
const SAG = 0.025;
// The terrain is coarser than a cliff edge: the highest ground near an anchor keeps the line from diving into the rock.
const ANCHOR_RADIUS_M = 3;
const PROFILE_STEPS = 200;
const TIMEOUT_MS = 15_000;

sharp.block({ operation: ['VipsForeignLoad'] });
sharp.unblock({ operation: ['VipsForeignLoadWebpBuffer'] });

const tileXY = (lon: number, lat: number, z: number) => {
  const n = 2 ** z;
  return [
    ((lon + 180) / 360) * n,
    ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n,
  ];
};

type Tile = Float32Array;

const fetchTile = async (z: number, x: number, y: number, signal: AbortSignal): Promise<Tile | null> => {
  const url = `${process.env.TERRAIN_TILES_URL}/${z}/${x}/${y}.webp`;
  const response = await fetch(url, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Terrain tile ${z}/${x}/${y}: HTTP ${response.status}`);
  const { data, info } = await sharp(Buffer.from(await response.arrayBuffer()))
    .raw()
    .toBuffer({ resolveWithObject: true });
  const heights = new Float32Array(info.width * info.height);
  for (let i = 0; i < heights.length; i++) {
    const p = i * info.channels;
    const h = data[p] * 256 + data[p + 1] + data[p + 2] / 256 - 32768;
    // Nodata (sea, holes) decodes to about -32768.
    heights[i] = h < -1000 ? 0 : h;
  }
  return heights;
};

const tilesAround = (anchors: number[][], z: number) => {
  const keys = new Set<string>();
  const [a, b] = anchors.map(([lon, lat]) => tileXY(lon, lat, z));
  // Every tile the line passes through, column by column: sampling along it can miss a tile it only clips.
  for (let x = Math.floor(Math.min(a[0], b[0])); x <= Math.floor(Math.max(a[0], b[0])); x++) {
    const dx = b[0] - a[0];
    const [t0, t1] = dx === 0 ? [0, 1] : [(x - a[0]) / dx, (x + 1 - a[0]) / dx].map((t) => Math.min(1, Math.max(0, t)));
    const [y0, y1] = [a[1] + (b[1] - a[1]) * t0, a[1] + (b[1] - a[1]) * t1];
    for (let y = Math.floor(Math.min(y0, y1)); y <= Math.floor(Math.max(y0, y1)); y++) keys.add(`${x}/${y}`);
  }
  // The anchors' search discs can reach into a neighbour.
  const pad = (ANCHOR_RADIUS_M * 2 ** z) / (C * Math.cos((anchors[0][1] * Math.PI) / 180));
  for (const [x, y] of [a, b]) {
    for (const dx of [-pad, pad]) for (const dy of [-pad, pad]) keys.add(`${Math.floor(x + dx)}/${Math.floor(y + dy)}`);
  }
  return [...keys].map((k) => k.split('/').map(Number));
};

const loadGrid = async (anchors: number[][], signal: AbortSignal) => {
  for (let z = MAX_ZOOM; z >= 0; z--) {
    const keys = tilesAround(anchors, z);
    if (keys.length > MAX_TILES) continue;
    const tiles = await Promise.all(keys.map(([x, y]) => fetchTile(z, x, y, signal)));
    if (tiles.some((t) => t === null)) continue;
    const byKey = new Map(keys.map(([x, y], i) => [`${x}/${y}`, tiles[i]!]));
    const heightAt = (lon: number, lat: number) => {
      const [fx, fy] = tileXY(lon, lat, z);
      const x = Math.floor(fx);
      const y = Math.floor(fy);
      const h = byKey.get(`${x}/${y}`);
      if (!h) throw new Error(`Terrain tile ${z}/${x}/${y} not loaded`);
      const W = TILE_PX;
      const u = Math.min(W - 1, Math.max(0, (fx - x) * W - 0.5));
      const v = Math.min(W - 1, Math.max(0, (fy - y) * W - 0.5));
      const u0 = Math.min(W - 2, Math.floor(u));
      const v0 = Math.min(W - 2, Math.floor(v));
      const fu = u - u0;
      const fv = v - v0;
      const i = v0 * W + u0;
      return h[i] * (1 - fu) * (1 - fv) + h[i + 1] * fu * (1 - fv) + h[i + W] * (1 - fu) * fv + h[i + W + 1] * fu * fv;
    };
    const resolution = (C * Math.cos((anchors[0][1] * Math.PI) / 180)) / 2 ** z / TILE_PX;
    return { heightAt, resolution, zoom: z, tileCount: keys.length };
  }
  throw new Error('No terrain for the line');
};

const round1 = (v: number) => Math.round(v * 10) / 10;

export const measureLineOnTerrain = async (anchors: number[][]) => {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const grid = await loadGrid(anchors, signal);
  const { heightAt, resolution } = grid;
  const [[lonA, latA], [lonB, latB]] = anchors;
  const k = Math.cos((((latA + latB) / 2) * Math.PI) / 180);
  const mPerDegLat = C / 360;
  const east = (lonB - lonA) * mPerDegLat * k;
  const [, yA] = tileXY(lonA, latA, 0);
  const [, yB] = tileXY(lonB, latB, 0);
  const south = (yB - yA) * C * k;
  const length = Math.hypot(east, south);

  const anchorHeight = ([lon, lat]: number[]) => {
    const step = Math.max(0.5, resolution / 2);
    let best = heightAt(lon, lat);
    for (let de = -ANCHOR_RADIUS_M; de <= ANCHOR_RADIUS_M; de += step) {
      for (let dn = -ANCHOR_RADIUS_M; dn <= ANCHOR_RADIUS_M; dn += step) {
        if (de * de + dn * dn > ANCHOR_RADIUS_M ** 2) continue;
        best = Math.max(best, heightAt(lon + de / (mPerDegLat * k), lat + dn / mPerDegLat));
      }
    }
    return best;
  };
  const ha = anchorHeight(anchors[0]);
  const hb = anchorHeight(anchors[1]);

  const samples = Math.min(6000, Math.max(2, Math.ceil(length / Math.max(0.25, resolution / 2))));
  let maxHeight = 0;
  const ground: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const g = heightAt(lonA + (lonB - lonA) * t, latA + (latB - latA) * t);
    const chord = ha + (hb - ha) * t;
    maxHeight = Math.max(maxHeight, chord - g);
    ground.push(g);
  }
  const profile = Array.from({ length: PROFILE_STEPS + 1 }, (_, i) => round1(ground[Math.round((i / PROFILE_STEPS) * samples)]));

  const estimate: Omit<LineTerrainEstimate, 'lineId' | 'measuredAt'> = {
    anchors,
    length: round1(length),
    length3d: round1(Math.hypot(length, hb - ha)),
    anchorHeights: [round1(ha), round1(hb)],
    heightDiff: round1(hb - ha),
    maxHeight: round1(maxHeight),
    sag: SAG,
    resolution: round1(resolution),
    profile,
  };
  return { estimate, zoom: grid.zoom, tileCount: grid.tileCount };
};

export const lineAnchors = (geoJson: string) => {
  const feature = (JSON.parse(geoJson) as FeatureCollection<LineString>).features[0];
  const coordinates = feature?.geometry?.coordinates;
  if (!coordinates || coordinates.length < 2) return undefined;
  return [coordinates[0], coordinates[coordinates.length - 1]].map(([lon, lat]) => [lon, lat]);
};

// Errors are logged, not thrown: a line without an estimate is measured by the hourly job later.
export const refreshLineTerrainEstimate = async (line: Pick<DDBLineDetailTypes['Entity'], 'lineId' | 'geoJson'>) => {
  const start = Date.now();
  const anchors = lineAnchors(line.geoJson);
  if (!anchors) {
    logger.warn('line not measured: no anchors', { lineId: line.lineId });
    return false;
  }
  try {
    const { estimate, zoom, tileCount } = await measureLineOnTerrain(anchors);
    await db.putLineTerrainEstimate({ ...estimate, lineId: line.lineId, measuredAt: new Date().toISOString() });
    logger.info('line measured on terrain', { lineId: line.lineId, zoom, tileCount, ms: Date.now() - start });
    return true;
  } catch (error) {
    logger.error('line terrain measuring failed', {
      lineId: line.lineId,
      ms: Date.now() - start,
      message: (error as Error).message,
      stack: (error as Error).stack,
    });
    return false;
  }
};

// Old lines, and any whose measuring failed or went stale, a few per run until all are done.
export const measureUnmeasuredLines = async (opts: { maxLines: number; budgetMs: number }) => {
  const start = Date.now();
  const [lines, estimates] = await Promise.all([db.getAllLines(), db.getAllLineTerrainEstimates()]);
  const byLine = new Map(estimates.map((e) => [e.lineId, e]));
  const due = lines.filter((line) => {
    const anchors = lineAnchors(line.geoJson);
    const estimate = byLine.get(line.lineId);
    return anchors && (!estimate || !isEstimateOfAnchors(estimate, anchors));
  });
  const counts = { due: due.length, measured: 0, failed: 0 };
  // In random order, so lines that keep failing never hold back the rest.
  const batch = due.sort(() => Math.random() - 0.5).slice(0, opts.maxLines);
  for (const line of batch) {
    if (Date.now() - start > opts.budgetMs) break;
    if (await refreshLineTerrainEstimate(line)) counts.measured++;
    else counts.failed++;
  }
  logger.info('unmeasured lines measured', counts);
};
