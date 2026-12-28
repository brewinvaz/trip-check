import type { Bunch, Gap, RoutePath, Spacing } from "@/lib/types";

/** A trip in one direction, with when it reaches each stop it still has to call at. */
export interface SpacedTrip {
  /** Null until its vehicle has started it. */
  vehicleId: string | null;
  stops: { stopId: string; at: number }[];
}

type Path = Pick<RoutePath, "stopIds" | "minutes">;

const MINUTE = 60_000;
const BUNCH = 2 * MINUTE;
const GAP = 15;
/** Two that only meet further ahead than this, as from two branches, aren't together yet. */
const SOON = 5 * MINUTE;
/** One due a moment ago is probably still at the stop. */
const JUST_GONE = 30_000;

type Wait = Omit<Gap, "usual">;

interface Placed {
  id: string;
  at: number;
  stopId: string;
  calls: Map<string, number>;
}

/** Vehicles on the road in the order they are along the path, from the first stop to the last. */
function place(path: Path, trips: SpacedTrip[], now: number): Placed[] {
  const order = new Map(path.stopIds.map((stopId, i) => [stopId, i]));
  const total = Math.max(1, ...path.minutes);
  return trips
    .flatMap(({ vehicleId, stops }): Placed[] => {
      const ahead = stops.filter(({ stopId, at }) => order.has(stopId) && at >= now - JUST_GONE);
      const [next] = ahead;
      const i = next ? (order.get(next.stopId) ?? 0) : 0;
      if (!vehicleId || !next) return [];
      const there = path.minutes[i] ?? 0;
      const before = path.minutes[i - 1] ?? there;
      const minute = Math.max(before, there - Math.max(0, next.at - now) / MINUTE);
      const calls = new Map([...ahead].reverse().map(({ stopId, at }) => [stopId, at]));
      return [{ id: vehicleId, at: round(minute / total), stopId: next.stopId, calls }];
    })
    .sort((a, b) => a.at - b.at);
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/** The first stop that both still have to call at, if they get there together. */
function meeting(a: Placed, b: Placed, now: number): string | null {
  // The one further along decides, because the other has all of its stops ahead too.
  for (const [stopId, at] of [...b.calls].reverse()) {
    const other = a.calls.get(stopId);
    if (other === undefined) continue;
    const together = Math.abs(at - other) <= BUNCH && Math.min(at, other) <= now + SOON;
    return together ? stopId : null;
  }
  return null;
}

/** Three in a row are one bunch. */
function bunchesOf(placed: Placed[], now: number): Bunch[] {
  const bunches: Bunch[] = [];
  let last: Placed | undefined;
  for (const vehicle of placed) {
    const stopId = last ? meeting(last, vehicle, now) : null;
    const open = bunches.at(-1);
    if (last && stopId) {
      if (open?.vehicleIds.includes(last.id)) {
        open.vehicleIds.push(vehicle.id);
        open.stopId = stopId;
      } else bunches.push({ vehicleIds: [last.id, vehicle.id], stopId });
    }
    last = vehicle;
  }
  return bunches;
}

/** The wait behind each vehicle at its next stop, when it is 15 minutes or longer. */
function longWaits(placed: Placed[], trips: SpacedTrip[]): Wait[] {
  return placed.flatMap(({ id, stopId, calls }) => {
    const here = calls.get(stopId) ?? 0;
    const after = trips
      .filter(({ vehicleId }) => vehicleId !== id)
      .flatMap(({ stops }) => stops.filter((stop) => stop.stopId === stopId && stop.at > here))
      .map(({ at }) => at);
    if (!after.length) return [];
    const minutes = Math.round((Math.min(...after) - here) / MINUTE);
    return minutes < GAP ? [] : [{ afterVehicleId: id, stopId, minutes }];
  });
}

/** Where the vehicles of one direction are, the bunches, and the waits that may be gaps. */
export function spacingOf(
  path: Path & Pick<RoutePath, "directionId">,
  trips: SpacedTrip[],
  now: number,
): Omit<Spacing, "gaps"> & { bunches: Bunch[]; gaps: Wait[] } {
  const placed = place(path, trips, now);
  return {
    directionId: path.directionId,
    vehicles: placed.map(({ id, at, stopId }) => ({ id, at, stopId })),
    bunches: bunchesOf(placed, now),
    gaps: longWaits(placed, trips),
  };
}

/** The usual one of these minutes between trips. */
export function usualOf(minutes: number[]): number | null {
  const middle = [...minutes].sort((a, b) => a - b)[Math.floor(minutes.length / 2)];
  return middle === undefined ? null : Math.max(1, Math.round(middle));
}

/** Where branches join, trips can come 2 and then 9 minutes apart, and no one number is usual. */
export function steadyGap(minutes: number[]): number | null {
  const usual = usualOf(minutes);
  if (usual === null) return null;
  const near = minutes.filter((gap) => Math.abs(gap - usual) <= Math.max(2, usual / 4));
  return near.length >= minutes.length * 0.7 ? usual : null;
}

/** A long wait is a gap only where people usually wait less than half as long. */
export const isGap = ({ minutes }: Pick<Gap, "minutes">, usual: number | null): boolean =>
  usual !== null && minutes >= GAP && minutes > 2 * usual;
