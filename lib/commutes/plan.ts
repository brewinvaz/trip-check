import type { Line, Mode, Ride, RouteAnswer, Station } from "@/lib/types";

/** A ride with what the timetable knows about it, so that the rules need no lookups. */
export interface RidePlan {
  ride: Ride;
  /** What people call it: "504" or "Line 1". */
  label: string;
  fromName: string;
  toName: string;
  towards: string;
  /** Every stop or station from the first to the last, both included. */
  placeIds: string[];
  /** The way it heads on leaving each of them. Line 1 turns from south to north at Union. */
  headings: string[];
}

export const rideLabel = ({ mode, routeId }: { mode: Mode; routeId: string }) =>
  mode === "subway" ? `Line ${routeId}` : routeId;

/** Null when the route no longer goes from the one stop to the other. */
export function planSurface(ride: Ride, answer: RouteAnswer | null): RidePlan | null {
  const path = answer?.paths.find((one) => one.directionId === ride.directionId);
  if (!answer || !path) return null;
  const start = path.stopIds.indexOf(ride.fromId);
  const end = path.stopIds.indexOf(ride.toId, start + 1);
  if (start < 0 || end < 0) return null;
  const placeIds = path.stopIds.slice(start, end + 1);
  const { mode } = answer.route;
  return {
    ride: { ...ride, mode },
    label: rideLabel({ mode, routeId: ride.routeId }),
    fromName: answer.stops[ride.fromId]?.name ?? "your stop",
    toName: answer.stops[ride.toId]?.name ?? "your stop",
    towards: path.towards,
    placeIds,
    headings: placeIds.map(() => path.name),
  };
}

/** The direction follows from the two stations, so whatever was sent is put right. */
export function planSubway(
  ride: Ride,
  line: Line | undefined,
  stations: Pick<Station, "id" | "name" | "lon">[],
): RidePlan | null {
  const start = line?.stationIds.indexOf(ride.fromId) ?? -1;
  const end = line?.stationIds.indexOf(ride.toId) ?? -1;
  if (!line || start < 0 || end < 0 || start === end) return null;
  const directionId = end > start ? 0 : 1;
  const placeIds =
    end > start
      ? line.stationIds.slice(start, end + 1)
      : line.stationIds.slice(end, start + 1).reverse();
  const from = stations.find(({ id }) => id === ride.fromId);
  const to = stations.find(({ id }) => id === ride.toId);
  const across = (to?.lon ?? 0) > (from?.lon ?? 0) ? "Eastbound" : "Westbound";
  return {
    ride: { ...ride, mode: "subway", directionId },
    label: `Line ${line.id}`,
    fromName: from?.name ?? "your station",
    toName: to?.name ?? "your station",
    towards: line.towards[directionId],
    placeIds,
    headings: placeIds.map((id) => (line.id === "1" ? aroundUnion(line, id, directionId) : across)),
  };
}

/** Line 1 is a U with Union at the bottom: trains go south until Union, and north after it. */
function aroundUnion(line: Line, stationId: string, directionId: 0 | 1): string {
  const past = line.stationIds.indexOf(stationId) - line.stationIds.indexOf("union");
  const before = directionId === 0 ? past < 0 : past > 0;
  return before ? "Southbound" : "Northbound";
}
