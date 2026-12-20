// What the 2D map and the pages need from 3D without loading it: three.js stays in the 3D chunk.
import { round } from '@turf/turf';

import { terrainBaseUrl } from 'app/api/constants';

export type Camera3D = {
  // The ground point the camera looks at.
  lon: number;
  lat: number;
  // Metres from the camera to that point.
  distance: number;
  // Degrees clockwise from north.
  heading: number;
  // Degrees below the horizon.
  pitch: number;
};

export type View2D = { longitude: number; latitude: number; zoom: number; bearing?: number };

// Straight down, as the 2D map looks: 3D tilts in from here and back to here before 2D shows again.
export const TOP_DOWN_PITCH = 89;

// 3D is offered from about region level; it closes a little further out, so it does not flicker at the edge.
export const MIN_3D_ZOOM = 10;
const EXIT_3D_ZOOM = 9.5;
export const FOV_DEGREES = 50;
const C = 40075016.686;
// Mapbox's tiles are 512 px.
const metresPerPixel = (zoom: number, lat: number) => (C * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);
const tanHalfFov = Math.tan(((FOV_DEGREES / 2) * Math.PI) / 180);

export const zoomToDistance = (zoom: number, lat: number, viewportHeight: number) =>
  (viewportHeight * metresPerPixel(zoom, lat)) / (2 * tanHalfFov);

export const distanceToZoom = (distance: number, lat: number, viewportHeight: number) =>
  Math.log2((C * Math.cos((lat * Math.PI) / 180) * viewportHeight) / (512 * 2 * distance * tanHalfFov));

export const isTooFarFor3d = (camera: Camera3D, viewportHeight: number) =>
  distanceToZoom(camera.distance, camera.lat, viewportHeight) < EXIT_3D_ZOOM;

export const camera3dFrom2d = (view: View2D, viewportHeight: number): Camera3D => ({
  lon: view.longitude,
  lat: view.latitude,
  distance: zoomToDistance(view.zoom, view.latitude, viewportHeight),
  heading: view.bearing ?? 0,
  pitch: TOP_DOWN_PITCH,
});

export const view2dFrom3d = (camera: Camera3D, viewportHeight: number): View2D => ({
  longitude: camera.lon,
  latitude: camera.lat,
  zoom: Math.max(0, distanceToZoom(camera.distance, camera.lat, viewportHeight)),
  bearing: camera.heading,
});

export const map3dUrlSearchParams = {
  key: '3d',
  parse: (searchParams: URLSearchParams): Camera3D | undefined => {
    const parts = searchParams.get('3d')?.split(',').map(parseFloat);
    if (!parts || parts.length < 5 || parts.some((p) => !Number.isFinite(p))) return undefined;
    const [lon, lat, distance, heading, pitch] = parts;
    return { lon, lat, distance: Math.max(20, distance), heading, pitch: Math.min(89, Math.max(2, pitch)) };
  },
  stringify: (c: Camera3D) =>
    [round(c.lon, 5), round(c.lat, 5), Math.round(c.distance), Math.round(c.heading), Math.round(c.pitch)].join(','),
};

// 3D is offered only where the terrain is sharp: Mapterhorn has tiles at this zoom (about 3 m or finer) where a
// country's fine terrain is in, and none where only the coarse world terrain is.
const FINE_TERRAIN_ZOOM = 14;
const fineTerrain = new Map<string, Promise<boolean>>();
export const hasFineTerrain = (lon: number, lat: number) => {
  const n = 2 ** FINE_TERRAIN_ZOOM;
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
  const key = `${FINE_TERRAIN_ZOOM}/${x}/${y}`;
  let found = fineTerrain.get(key);
  if (!found) {
    // A failed check offers 3D: it says why if the terrain cannot load.
    found = fetch(`${terrainBaseUrl}/${key}.webp`, { method: 'HEAD' })
      .then((r) => r.ok)
      .catch(() => true);
    fineTerrain.set(key, found);
  }
  return found;
};

let webgl: boolean | undefined;
export const isWebglAvailable = () => {
  if (webgl === undefined) {
    try {
      webgl = Boolean(document.createElement('canvas').getContext('webgl2'));
    } catch {
      webgl = false;
    }
  }
  return webgl;
};

export const keep3dSearch = (search = window.location.search) => {
  const view = new URLSearchParams(search).get(map3dUrlSearchParams.key);
  return view ? `?${map3dUrlSearchParams.key}=${view}` : '';
};
