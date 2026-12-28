import type { LonLat } from "@/lib/types";

/** A degree of longitude is this much of a degree of latitude in Toronto. */
const SQUASH = Math.cos((43.7 * Math.PI) / 180);
const METRES = 111_320;

export function metresBetween(a: LonLat, b: LonLat): number {
  return Math.hypot((b[0] - a[0]) * SQUASH, b[1] - a[1]) * METRES;
}

export const between = (a: LonLat, b: LonLat, share: number): LonLat => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
];

/** A line's shape with the distance to each of its points. */
export interface Track {
  points: LonLat[];
  metres: number[];
}

export function makeTrack(points: LonLat[]): Track {
  let sum = 0;
  const metres = points.map((point, n) => {
    const before = points[n - 1];
    if (before) sum += metresBetween(before, point);
    return sum;
  });
  return { points, metres };
}

/** How far along the track its nearest point to `place` is, and how far away that is. */
export function findOnTrack(track: Track, place: LonLat): { at: number; away: number } {
  let best = { at: 0, away: Number.POSITIVE_INFINITY };
  for (let n = 1; n < track.points.length; n++) {
    const a = track.points[n - 1] as LonLat;
    const b = track.points[n] as LonLat;
    const x = (b[0] - a[0]) * SQUASH;
    const y = b[1] - a[1];
    const square = x * x + y * y;
    const dot = (place[0] - a[0]) * SQUASH * x + (place[1] - a[1]) * y;
    const share = square ? Math.min(1, Math.max(0, dot / square)) : 0;
    const away = metresBetween(place, between(a, b, share));
    if (away < best.away) {
      const start = track.metres[n - 1] ?? 0;
      best = { at: start + ((track.metres[n] ?? start) - start) * share, away };
    }
  }
  return best;
}

export function pointOnTrack(track: Track, at: number): LonLat {
  const n = track.metres.findIndex((metres) => metres >= at);
  if (n === 0) return track.points[0] as LonLat;
  if (n < 0) return track.points.at(-1) as LonLat;
  const start = track.metres[n - 1] ?? 0;
  const end = track.metres[n] ?? start;
  const share = end > start ? (at - start) / (end - start) : 0;
  return between(track.points[n - 1] as LonLat, track.points[n] as LonLat, share);
}

/** The part of the track between two distances, in order. */
export function cutTrack(track: Track, from: number, to: number): LonLat[] {
  const start = Math.min(from, to);
  const end = Math.max(from, to);
  const inside = track.points.filter((_, n) => {
    const at = track.metres[n] ?? 0;
    return at > start && at < end;
  });
  return [pointOnTrack(track, start), ...inside, pointOnTrack(track, end)];
}
