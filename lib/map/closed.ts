import type { Alert, LonLat, Network } from "@/lib/types";
import { cutTrack, findOnTrack, makeTrack } from "./track";

export interface ClosedPart {
  lineId: string;
  shape: LonLat[];
}

/** The parts of each line that a closure covers: between two stations that it names, one after the other. */
export function closedParts({ lines, stations }: Network, alerts: Alert[]): ClosedPart[] {
  const places = new Map(stations.map(({ id, lon, lat }) => [id, [lon, lat] as LonLat]));
  return lines.flatMap((line) => {
    const closures = alerts.filter(
      ({ kind, routeIds }) => kind === "closure" && routeIds.includes(line.id),
    );
    if (!closures.length || line.shape.length < 2) return [];
    const track = makeTrack(line.shape);
    return runs(line.stationIds, closures).flatMap(([first, last]) => {
      const from = places.get(first);
      const to = places.get(last);
      if (!from || !to) return [];
      const shape = cutTrack(track, findOnTrack(track, from).at, findOnTrack(track, to).at);
      return [{ lineId: line.id, shape }];
    });
  });
}

/** The first and last station of each closed stretch. */
function runs(stationIds: string[], closures: Alert[]): [string, string][] {
  const found: [string, string][] = [];
  let open: [string, string] | null = null;
  for (const [n, id] of stationIds.entries()) {
    const before = stationIds[n - 1];
    const closed =
      before !== undefined &&
      closures.some((alert) => alert.stationIds.includes(before) && alert.stationIds.includes(id));
    if (!closed) open = null;
    else if (open) open[1] = id;
    else {
      open = [before, id];
      found.push(open);
    }
  }
  return found;
}
