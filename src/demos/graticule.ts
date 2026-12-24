/**
 * Meridians and parallels every five degrees, in the projection the state outlines use: an
 * Albers equal-area conic with standard parallels at 29.5° and 45.5° north, the lower 48's
 * part of d3's geoAlbersUsa at a scale of 1300.
 */
const rad = Math.PI / 180;
const SCALE = 1300;
const ORIGIN = [487.5, 305] as const;
const CENTER = [-0.6 * rad, 38.7 * rad] as const;
const CENTRAL_MERIDIAN = -96;

const south = Math.sin(29.5 * rad);
const n = (south + Math.sin(45.5 * rad)) / 2;
const c = 1 + south * (2 * n - south);
const r0 = Math.sqrt(c) / n;

function conic(lambda: number, phi: number) {
  const r = Math.sqrt(c - 2 * n * Math.sin(phi)) / n;
  return [r * Math.sin(lambda * n), r0 - r * Math.cos(lambda * n)] as const;
}

const [cx, cy] = conic(...CENTER);

function project(longitude: number, latitude: number) {
  const [x, y] = conic((longitude - CENTRAL_MERIDIAN) * rad, latitude * rad);
  return `${(ORIGIN[0] + SCALE * (x - cx)).toFixed(1)} ${(ORIGIN[1] - SCALE * (y - cy)).toFixed(1)}`;
}

const steps = (from: number, to: number, by: number) =>
  Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
const line = (points: string[]) => `M${points.join("L")}`;

export const graticule = [
  ...steps(-135, -55, 5).map((lon) =>
    line(steps(18, 56, 2).map((lat) => project(lon, lat))),
  ),
  ...steps(20, 55, 5).map((lat) =>
    line(steps(-138, -52, 2).map((lon) => project(lon, lat))),
  ),
].join("");
