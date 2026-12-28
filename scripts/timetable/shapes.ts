import { fields, type Zip } from "./download.ts";

/** Longitude first. */
export type LonLat = [number, number];

const KX = 111_320 * Math.cos((43.7 * Math.PI) / 180);
const KY = 110_570;

export const metres = (a: LonLat, b: LonLat) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY);
export const round = (degrees: number) => Number(degrees.toFixed(5));

function offLine(point: LonLat, from: LonLat, to: LonLat): number {
  const [dx, dy] = [(to[0] - from[0]) * KX, (to[1] - from[1]) * KY];
  const [px, py] = [(point[0] - from[0]) * KX, (point[1] - from[1]) * KY];
  const length = dx * dx + dy * dy;
  const along = length ? Math.min(1, Math.max(0, (px * dx + py * dy) / length)) : 0;
  return Math.hypot(px - along * dx, py - along * dy);
}

/** Keeps only the points a line needs to stay within `tolerance` metres of where it was. */
export function simplify(points: LonLat[], tolerance = 6): LonLat[] {
  const [first, last] = [points[0], points.at(-1)];
  if (!first || !last || points.length < 3) return points;
  let furthest = 0;
  let worst = tolerance;
  points.forEach((point, i) => {
    const off = offLine(point, first, last);
    if (off > worst) {
      furthest = i;
      worst = off;
    }
  });
  if (!furthest) return [first, last];
  return [
    ...simplify(points.slice(0, furthest + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(furthest), tolerance),
  ];
}

const COLUMNS = ["shape_id", "shape_pt_lon", "shape_pt_lat", "shape_pt_sequence"];

export async function readShapes(zip: Zip, wanted: Set<string>): Promise<Map<string, LonLat[]>> {
  const found = new Map<string, { order: number; at: LonLat }[]>();
  let columns: number[] | null = null;
  for await (const lines of zip.lines("shapes.txt")) {
    for (const line of lines) {
      const values = fields(line);
      if (!columns) {
        columns = COLUMNS.map((name) => values.indexOf(name));
        continue;
      }
      const [id = "", lon, lat, order] = columns.map((column) => values[column]);
      if (!wanted.has(id)) continue;
      const points = found.get(id) ?? [];
      points.push({ order: Number(order), at: [Number(lon), Number(lat)] });
      found.set(id, points);
    }
  }
  return new Map(
    [...found].map(([id, points]) => {
      const line = points.sort((a, b) => a.order - b.order).map(({ at }) => at);
      return [id, simplify(line).map(([lon, lat]): LonLat => [round(lon), round(lat)])];
    }),
  );
}
