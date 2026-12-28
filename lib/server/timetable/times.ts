import { usualOf } from "@/lib/feeds/spacing";
import { MINUTE } from "@/lib/time";
import type { Direction, Ride, RouteHours, Scheduled } from "@/lib/types";
import { serviceDay } from "./days";
import { timetable, trips } from "./files";
import type { TripSummary } from "./trips";

const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** For the live feeds, which look up thousands of trips at once. */
export interface FeedLookup {
  /** The number on the pole, by the id in the live feeds. */
  stop(feedStopId: string): string | null;
  trip(tripId: string): TripSummary | null;
  /**
   * For a trip that the timetable doesn't have, from its route and the stops it still has to make.
   * `first` is the number of the first of them in the trip, counted from 1.
   */
  guess(routeId: string, stopIds: string[], first?: number): TripSummary | null;
  /** When a trip is due at a stop, on the service day closest to `near`. */
  due(tripId: string, stopId: string, near: Date): Date | null;
}

export async function feedLookup(): Promise<FeedLookup> {
  const { poles } = timetable();
  const table = await trips();
  return {
    stop: (feedStopId) => poles.get(feedStopId) ?? null,
    trip: (tripId) => table.trip(tripId),
    guess: (routeId, stopIds, first) => table.guess(routeId, stopIds, first),
    due: (tripId, stopId, near) => table.due(tripId, stopId, near),
  };
}

/** When a live trip is due at a stop by the timetable. */
export const dueAt = async (tripId: string, stopId: string, near: Date): Promise<Date | null> =>
  (await trips()).due(tripId, stopId, near);

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? null;

/** Scheduled minutes on board, from the trips around that time. */
export async function rideMinutes(ride: Ride, at: Date): Promise<number | null> {
  const { routeId, directionId, fromId: stopId, toId } = ride;
  const now = at.getTime();
  const table = await trips();
  for (const reach of [HOUR, DAY]) {
    const near = table.departures(
      { routeId, directionId, stopId, toId },
      now - reach / 2,
      now + reach,
    );
    const seconds = median(near.map((trip) => trip.ride));
    if (seconds !== null) return Math.max(1, Math.round(seconds / 60));
  }
  return usualRide(ride);
}

/** For a ride that nothing makes that day. */
function usualRide({ routeId, directionId, fromId, toId }: Ride): number | null {
  const { lines, paths } = timetable();
  const line = lines.get(routeId);
  const path = line
    ? { stopIds: line.stationIds, minutes: line.minutes }
    : paths.get(routeId)?.find((way) => way.directionId === directionId);
  const from = path?.minutes[path.stopIds.indexOf(fromId)];
  const to = path?.minutes[path.stopIds.indexOf(toId)];
  if (from === undefined || to === undefined) return null;
  const minutes = line && directionId === 1 ? from - to : to - from;
  return minutes > 0 ? Math.max(1, Math.round(minutes)) : null;
}

const gapsOf = (times: number[]) => times.slice(1).map((at, i) => (at - (times[i] ?? at)) / MINUTE);

/** The minutes between one trip and the next at a stop or station, around that time. */
export async function gapsAround(
  routeId: string,
  directionId: Direction,
  placeId: string,
  at: Date,
): Promise<number[]> {
  const { stations, lines } = timetable();
  const table = await trips();
  const stopIds = lines.has(routeId)
    ? [placeId]
    : [placeId, ...(stations.get(placeId)?.stopIds ?? [])];
  for (const stopId of stopIds) {
    const from = { routeId, directionId, stopId };
    const near = table.departures(from, at.getTime() - HOUR, at.getTime() + HOUR);
    if (near.length > 1) return gapsOf(near.map((trip) => trip.at));
  }
  return [];
}

/** The usual minutes between trips at a stop or station at that time. */
export async function usualGap(...where: Parameters<typeof gapsAround>): Promise<number | null> {
  return usualOf(await gapsAround(...where));
}

/** When the timetable has trips that make this ride, soonest first. */
export async function departuresFor(ride: Ride, after: Date, until: Date): Promise<string[]> {
  const { routeId, directionId, fromId: stopId, toId } = ride;
  const table = await trips();
  return table
    .departures({ routeId, directionId, stopId, toId }, after.getTime(), until.getTime())
    .map(({ at }) => new Date(at).toISOString());
}

/** The next departures from the timetable, soonest first. */
export async function nextScheduled(
  stopId: string,
  routeId: string,
  directionId: Direction,
  after: Date,
  count: number,
): Promise<string[]> {
  const from = after.getTime();
  const next = (await trips()).departures({ routeId, directionId, stopId }, from, from + DAY);
  return next.slice(0, count).map(({ at }) => new Date(at).toISOString());
}

/** Every route at a stop that isn't in `except`, with its next scheduled times. */
export async function scheduledAt(
  stopId: string,
  except: string[],
  after: Date,
): Promise<Scheduled[]> {
  const table = await trips();
  const routeIds = timetable().stops.get(stopId)?.routeIds ?? [];
  const from = after.getTime();
  return routeIds
    .filter((routeId) => !except.includes(routeId))
    .flatMap((routeId) =>
      ([0, 1] as const).flatMap((directionId) => {
        const next = table
          .departures({ routeId, directionId, stopId }, from, from + DAY)
          .slice(0, 3);
        return [...Map.groupBy(next, ({ towards }) => towards)].map(([towards, same]) => ({
          routeId,
          towards,
          times: same.map(({ at }) => new Date(at).toISOString()),
        }));
      }),
    )
    .sort((a, b) => (a.times[0] ?? "").localeCompare(b.times[0] ?? ""));
}

/** The stop that most branches of a route pass, close to the middle. */
function busyStop(routeId: string, directionId: Direction): string {
  const { lines, paths } = timetable();
  const line = lines.get(routeId);
  if (line) return line.stationIds[Math.floor(line.stationIds.length / 2)] ?? "";
  const path = paths.get(routeId)?.find((way) => way.directionId === directionId);
  if (!path) return "";
  const passes = path.stopIds.map((_, i) => path.runs.filter((run) => run.includes(i)).length);
  const most = Math.max(...passes);
  const busy = path.stopIds.filter((_, i) => passes[i] === most);
  return busy[Math.floor(busy.length / 2)] ?? "";
}

export async function routeHours(routeId: string, at: Date): Promise<RouteHours[]> {
  const route = timetable().routes.get(routeId);
  if (!route) return [];
  const table = await trips();
  const now = at.getTime();
  const night = route.tags.includes("night");
  // From 7 in the morning, people ask about the night that comes.
  const day = serviceDay(night ? new Date(now - 3 * HOUR) : at);
  return ([0, 1] as const).map((directionId) => {
    const hours = table.hours(routeId, directionId, day, night);
    const stopId = busyStop(routeId, directionId);
    const near = table.departures({ routeId, directionId, stopId }, now - HOUR, now + HOUR);
    const gaps = gapsOf(near.map((trip) => trip.at)).sort((a, b) => a - b);
    const part = (share: number) =>
      Math.max(1, Math.round(gaps[Math.floor((gaps.length - 1) * share)] ?? 0));
    return {
      directionId,
      first: hours?.first.toISOString() ?? null,
      last: hours?.last.toISOString() ?? null,
      every: gaps.length ? [part(0.2), part(0.8)] : null,
    };
  });
}
