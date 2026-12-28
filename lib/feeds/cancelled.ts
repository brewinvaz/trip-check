import { atToronto, MINUTE } from "@/lib/time";
import type { Arrival, Route, Scheduled } from "@/lib/types";
import type { Entity } from "./gtfs";
import type { FeedLookup, KnownTrip } from "./predictions";

export interface CancelledTrip extends KnownTrip {
  tripId: string;
  mode: "bus" | "streetcar";
  /** "20261228", the service day it is for. */
  startDate?: string;
}

const CANCELED = 3;

/** Cancelled trips stay apart from predictions, so nothing can take one for a bus that is coming. */
export function readCancelled(
  entities: Entity[],
  routes: ReadonlyMap<string, Pick<Route, "mode">>,
  lookup: Pick<FeedLookup, "trip">,
): CancelledTrip[] {
  return entities.flatMap(({ tripUpdate }): CancelledTrip[] => {
    const { tripId, routeId = "", scheduleRelationship, startDate } = tripUpdate?.trip ?? {};
    if (!tripId || scheduleRelationship !== CANCELED) return [];
    // It often has no times of its own, so only one that the timetable has can be placed.
    const trip = lookup.trip(tripId);
    const mode = routes.get(trip?.routeId ?? "")?.mode;
    if (!trip || !mode || mode === "subway" || (routeId && routeId !== trip.routeId)) return [];
    return [{ ...trip, tripId, mode, startDate }];
  });
}

const DAY = 24 * 60 * MINUTE;
/** People look this far ahead for the next one. */
const SOON = 60 * MINUTE;

/** The cancelled trips that were due at a stop in the next 24 hours, soonest first. */
export function cancelledAt(
  stopId: string,
  trips: CancelledTrip[],
  due: FeedLookup["due"],
  now: number,
): Arrival[] {
  return trips
    .flatMap(({ tripId, routeId, directionId, mode, towards, lastStopId, startDate }) => {
      if (stopId === lastStopId) return [];
      // The closest visit to the middle of those 24 hours is the only one inside them.
      const at = due(tripId, stopId, new Date(now + DAY / 2))?.getTime();
      if (at === undefined || at < now || at > now + DAY || !isOn(startDate, at)) return [];
      return {
        ...{ routeId, mode, towards, directionId, tripId },
        vehicleId: null,
        at: new Date(at).toISOString(),
        crowding: null,
        lateness: null,
      } satisfies Arrival;
    })
    .sort((a, b) => a.at.localeCompare(b.at));
}

/** A service day goes on into the next morning. */
function isOn(startDate: string | undefined, at: number): boolean {
  const [, year, month, day] = /^(\d{4})(\d\d)(\d\d)$/.exec(startDate ?? "") ?? [];
  if (!year) return true;
  const start = atToronto(`${year}-${month}-${day}`, 0).getTime();
  return at >= start && at < start + DAY + 6 * 60 * MINUTE;
}

export const dueSoon = (cancelled: Arrival[], now: number) =>
  cancelled.filter(({ at }) => Date.parse(at) >= now && Date.parse(at) <= now + SOON);

/** The timetable still has a cancelled trip, and nobody should wait for it. */
export function withoutCancelled(scheduled: Scheduled[], cancelled: Arrival[]): Scheduled[] {
  const off = new Set(cancelled.map(({ routeId, at }) => `${routeId} ${Date.parse(at)}`));
  return scheduled
    .map((one) => ({
      ...one,
      times: one.times.filter((at) => !off.has(`${one.routeId} ${Date.parse(at)}`)),
    }))
    .filter(({ times }) => times.length > 0);
}
