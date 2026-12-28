import type { OnTime } from "@/lib/types";
import type { FeedLookup, Prediction } from "./predictions";

/** Further out than this, the trip was matched with the wrong day, or the prediction is wrong. */
const BELIEVABLE = 90 * 60;
/**
 * In seconds. The TTC's limits: 1 minute early to 5 minutes late. It checks them only as a vehicle
 * leaves an end of its route. We check at the next stop, so our figure isn't the one it publishes.
 */
const EARLY = -60;
const LATE = 5 * 60;
const VERY_LATE = 10 * 60;

/** Seconds behind the timetable at the next stop, or null for a trip that the timetable doesn't have. */
export function latenessOf(
  { tripId, stops }: Pick<Prediction, "tripId" | "stops">,
  due: FeedLookup["due"],
  now: number,
): number | null {
  const next = stops.find(({ at }) => at >= now);
  if (!next) return null;
  const planned = due(tripId, next.stopId, new Date(next.at));
  if (!planned) return null;
  const seconds = Math.round((next.at - planned.getTime()) / 1000);
  return Math.abs(seconds) > BELIEVABLE ? null : seconds;
}

/** Counts the vehicles that can be compared with the timetable. The four parts add up to `measured`. */
export function countOnTime(lateness: (number | null)[]): Omit<OnTime, "feed"> {
  const known = lateness.filter((seconds) => seconds !== null);
  const count = (fits: (seconds: number) => boolean) => known.filter(fits).length;
  return {
    measured: known.length,
    early: count((seconds) => seconds < EARLY),
    onTime: count((seconds) => seconds >= EARLY && seconds <= LATE),
    late: count((seconds) => seconds > LATE && seconds <= VERY_LATE),
    veryLate: count((seconds) => seconds > VERY_LATE),
  };
}
