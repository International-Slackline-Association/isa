// The server measures stored lines the same way (core/features/line/terrainEstimate.ts).
const C = 40075016.686;
export const SAG = 0.025;
// The terrain is coarser than a cliff edge: the highest ground near an anchor keeps the line from diving into the rock.
const ANCHOR_RADIUS_M = 3;
export const HIGHER_GROUND_RADIUS_M = 15;
const HIGHER_GROUND_MIN_GAIN_M = 2;
const PROFILE_STEPS = 200;

export type HigherGround = { lon: number; lat: number; distance: number; gain: number };

export type MeasureResult = {
  length: number;
  length3d: number;
  anchorHeights: number[];
  heightDiff: number;
  maxHeight: number;
  // Somewhere the rigged line, with its sag, is below the ground.
  throughTerrain: boolean;
  sag: number;
  resolution: number;
  profile: number[];
  higherGround?: (HigherGround | null)[];
};

const round1 = (v: number) => Math.round(v * 10) / 10;

export const measureOnGrid = (
  anchors: number[][],
  heightAt: (lon: number, lat: number) => number,
  resolution: number,
): MeasureResult => {
  const [[lonA, latA], [lonB, latB]] = anchors;
  const k = Math.cos((((latA + latB) / 2) * Math.PI) / 180);
  const mPerDegLat = C / 360;
  const mercY = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
  const east = (lonB - lonA) * mPerDegLat * k;
  const south = (mercY(latB) - mercY(latA)) * C * k;
  const length = Math.hypot(east, south);
  const offset = (lon: number, lat: number, de: number, dn: number) =>
    [lon + de / (mPerDegLat * k), lat + dn / mPerDegLat] as const;

  const highestWithin = ([lon, lat]: number[], radius: number, step: number) => {
    let best = { h: heightAt(lon, lat), de: 0, dn: 0 };
    for (let de = -radius; de <= radius; de += step) {
      for (let dn = -radius; dn <= radius; dn += step) {
        if (de * de + dn * dn > radius * radius) continue;
        const h = heightAt(...offset(lon, lat, de, dn));
        if (h > best.h) best = { h, de, dn };
      }
    }
    return best;
  };
  const step = Math.max(0.5, resolution / 2);
  const ha = highestWithin(anchors[0], ANCHOR_RADIUS_M, step).h;
  const hb = highestWithin(anchors[1], ANCHOR_RADIUS_M, step).h;

  const samples = Math.min(6000, Math.max(2, Math.ceil(length / Math.max(0.25, resolution / 2))));
  let maxHeight = 0;
  let throughTerrain = false;
  const ground: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const g = heightAt(lonA + (lonB - lonA) * t, latA + (latB - latA) * t);
    const chord = ha + (hb - ha) * t;
    maxHeight = Math.max(maxHeight, chord - g);
    if (t > 0.05 && t < 0.95 && chord - SAG * length * 4 * t * (1 - t) < g) throughTerrain = true;
    ground.push(g);
  }

  const higherGround = anchors.map((anchor, i) => {
    const best = highestWithin(anchor, HIGHER_GROUND_RADIUS_M, Math.max(1, resolution));
    const gain = best.h - (i === 0 ? ha : hb);
    // At the edge of the search the anchor only sits on a slope; nearer, there is a crest or a top nearby.
    if (gain < HIGHER_GROUND_MIN_GAIN_M || Math.hypot(best.de, best.dn) > HIGHER_GROUND_RADIUS_M * 0.7) return null;
    const [lon, lat] = offset(anchor[0], anchor[1], best.de, best.dn);
    return { lon, lat, distance: round1(Math.hypot(best.de, best.dn)), gain: round1(gain) };
  });

  return {
    length: round1(length),
    length3d: round1(Math.hypot(length, hb - ha)),
    anchorHeights: [round1(ha), round1(hb)],
    heightDiff: round1(hb - ha),
    maxHeight: round1(maxHeight),
    throughTerrain,
    sag: SAG,
    resolution: round1(resolution),
    profile: Array.from({ length: PROFILE_STEPS + 1 }, (_, i) => round1(ground[Math.round((i / PROFILE_STEPS) * samples)])),
    higherGround,
  };
};
