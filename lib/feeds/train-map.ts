import { findOnTrack, makeTrack, pointOnTrack, type Track } from "@/lib/map/track";
import type { Direction, Line, LonLat, Station } from "@/lib/types";

/** A line's shape, with how far along it each station is. */
export interface Rails {
  track: Track;
  minutes: number[];
  metres: number[];
}

export function layRails(
  line: Pick<Line, "shape" | "stationIds" | "minutes">,
  stations: ReadonlyMap<string, Pick<Station, "lat" | "lon">>,
): Rails {
  const track = makeTrack(line.shape);
  const metres = line.stationIds.map((id) => {
    const station = stations.get(id);
    return station ? findOnTrack(track, [station.lon, station.lat]).at : 0;
  });
  return { track, minutes: line.minutes, metres };
}

function metresAt({ minutes, metres }: Rails, minute: number): number {
  const next = minutes.findIndex((at) => at >= minute);
  if (next < 0) return metres.at(-1) ?? 0;
  const from = Math.max(0, next - 1);
  const [start = 0, end = 0] = [minutes[from], minutes[next]];
  const share = end > start ? (minute - start) / (end - start) : 0;
  return (metres[from] ?? 0) + ((metres[next] ?? 0) - (metres[from] ?? 0)) * share;
}

const LOOK = 60;
const SQUASH = Math.cos((43.7 * Math.PI) / 180);

/** Degrees clockwise from north. */
const headingFrom = (a: LonLat, b: LonLat) =>
  (Math.round((Math.atan2((b[0] - a[0]) * SQUASH, b[1] - a[1]) * 180) / Math.PI) + 360) % 360;

/** Where on the map a train is, `place` minutes into its trip, and which way it points. */
export function spotOnMap(rails: Rails, directionId: Direction, place: number) {
  const end = rails.minutes.at(-1) ?? 0;
  const at = metresAt(rails, directionId === 0 ? place : end - place);
  const [lon, lat] = pointOnTrack(rails.track, at);
  const back = pointOnTrack(rails.track, Math.max(0, at - LOOK));
  const front = pointOnTrack(rails.track, at + LOOK);
  const bearing = directionId === 0 ? headingFrom(back, front) : headingFrom(front, back);
  return { lat: Number(lat.toFixed(5)), lon: Number(lon.toFixed(5)), bearing };
}
