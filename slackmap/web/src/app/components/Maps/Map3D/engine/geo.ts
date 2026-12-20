// Web Mercator in metres: x east, y south, from the top left of the world at zoom 0.
export const C = 40075016.686;
export const lon2gx = (lon: number) => ((lon + 180) / 360) * C;
export const lat2gy = (lat: number) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * C;
export const gx2lon = (gx: number) => (gx / C) * 360 - 180;
export const gy2lat = (gy: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * gy) / C))) * 180) / Math.PI;
// Ground metres per mercator metre.
export const scaleAt = (lat: number) => Math.cos((lat * Math.PI) / 180);
// Mercator stops at about ±85°; past ±80° there is nothing to roam.
export const MAX_LAT = 80;
