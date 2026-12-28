import { clock, dayName, MINUTE, toronto } from "@/lib/time";
import type { Arrival, Direction, Mode, Scheduled } from "@/lib/types";

export interface Row extends Arrival {
  cancelled?: true;
}

export interface ArrivalGroup {
  key: string;
  routeId: string;
  mode: Mode;
  directionId: Direction | null;
  arrivals: Row[];
}

/**
 * One group for each route and direction, the soonest first. Cancelled ones keep their place, and
 * don't take one from those that are coming.
 */
export function groupArrivals(
  arrivals: Arrival[],
  most = 3,
  cancelled: Arrival[] = [],
): ArrivalGroup[] {
  const groups = new Map<string, ArrivalGroup>();
  const off = cancelled.map((one): Row => ({ ...one, cancelled: true }));
  const inOrder: Row[] = [...arrivals, ...off].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  for (const arrival of inOrder) {
    const { routeId, mode, directionId } = arrival;
    const key = `${routeId}:${directionId ?? arrival.towards}`;
    const group = groups.get(key) ?? { key, routeId, mode, directionId, arrivals: [] };
    const coming = group.arrivals.filter((one) => !one.cancelled).length;
    if (coming < most) group.arrivals.push(arrival);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** An arrival that has gone by since the answer came. */
export const stillComing = (arrivals: Arrival[], now: number) =>
  arrivals.filter((arrival) => Date.parse(arrival.at) > now - MINUTE / 2);

export type Quiet =
  | { kind: "overnight"; first: { routeId: string; at: string } | null }
  | { kind: "later"; first: { routeId: string; at: string } }
  | { kind: "no-live"; first: { routeId: string; at: string } }
  | { kind: "nothing"; first: null };

/** The next departure in the timetable, of any route. */
export const firstScheduled = (scheduled: Scheduled[], now: number) =>
  scheduled
    .flatMap(({ routeId, times }) => times.map((at) => ({ routeId, at })))
    .filter(({ at }) => Date.parse(at) > now)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];

/** Why nothing live is coming to a stop, from what the timetable says is next. */
export function quietReason(scheduled: Scheduled[], now: number): Quiet {
  const first = firstScheduled(scheduled, now);
  const wait = first ? Date.parse(first.at) - now : Number.POSITIVE_INFINITY;
  if (first && wait <= 30 * MINUTE) return { kind: "no-live", first };
  if (isOvernight(now)) return { kind: "overnight", first: first ?? null };
  return first ? { kind: "later", first } : { kind: "nothing", first: null };
}

/** Between the last trips of one day and the first of the next. */
export function isOvernight(now: number): boolean {
  const { minutes, weekday } = toronto(now);
  return minutes >= 90 && minutes < (weekday === 7 ? 480 : 345);
}

/** "5:12 am", with the day when it is over 18 hours away. */
export const clockOrDay = (at: string, now: number) =>
  Date.parse(at) - now > 1080 * MINUTE ? `${dayName(at)}, ${clock(at)}` : clock(at);
