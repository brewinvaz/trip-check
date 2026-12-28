export interface Point {
  lat: number;
  lon: number;
}

/** Metres between two places in Toronto, as the crow flies. */
export function away(a: Point, b: Point): number {
  const east = (a.lon - b.lon) * 111_320 * Math.cos((43.7 * Math.PI) / 180);
  return Math.hypot(east, (a.lat - b.lat) * 110_570);
}
