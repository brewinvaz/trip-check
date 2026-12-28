import { MINUTE, shortClock } from "@/lib/time";
import type { Walk } from "@/lib/types";
import { followTrip, type TimedRide } from "./arrival";

export interface LeaveBy {
  /** Rounded down to the minute. Now, when it is too late. */
  at: Date;
  /** True when a departure on the way comes from the timetable, so nobody has seen it live. */
  about: boolean;
  /** True when even leaving now is too late. */
  late: boolean;
  arriveAt: Date;
}

/** For a route that hardly runs, where the timetable can't say how far apart its trips are. */
const RARE = 60;

/**
 * The latest time to leave that still arrives by `arriveBy`: just in time for the last departure
 * that does. `scheduled` has the first ride's departures in the timetable, in minutes from now.
 * Null when it can't be told.
 */
export async function leaveBy(
  steps: (TimedRide | Walk)[],
  scheduled: number[],
  arriveBy: Date | null,
  now: Date,
): Promise<LeaveBy | null> {
  const rides = steps.filter((step) => step.kind === "ride");
  const [first] = rides;
  if (!arriveBy || !first || rides.some(({ open }) => !open)) return null;
  const moment = (minutes: number) => new Date(now.getTime() + Math.round(minutes * MINUTE));
  const start = steps.indexOf(first);
  const walk = steps.slice(0, start).reduce((sum, step) => sum + minutesOn(step), 0);

  // One that is due close to the last live one is probably that same one, and may have gone by then.
  const live = Math.max(...first.coming);
  const apart = (await first.usualGap(moment(live))) ?? RARE;
  const later = scheduled.filter((minutes) => minutes >= live + apart / 2);

  const latestFirst = [...first.coming, ...later]
    .filter((minutes) => minutes >= walk && moment(minutes) <= arriveBy)
    .sort((a, b) => b - a);
  for (const boards of latestFirst) {
    const leaveAt = moment(boards - walk);
    const trip = steps.with(start, { ...first, coming: [boards] });
    const { arriveAt, rides: times } = await followTrip(trip, leaveAt, now);
    if (!arriveAt || arriveAt > arriveBy) continue;
    const about = boards > live || times.some(isGuess);
    return { at: toMinute(leaveAt), about, late: false, arriveAt };
  }

  const { arriveAt, rides: times } = await followTrip(steps, now, now);
  if (!arriveAt || arriveAt <= arriveBy) return null;
  return { at: toMinute(now), about: times.some(isGuess), late: true, arriveAt };
}

const minutesOn = (step: TimedRide | Walk) => (step.kind === "walk" ? step.minutes : 0);
const isGuess = (times: { every: number | null } | null) => times?.every != null;
const toMinute = (at: Date) => new Date(Math.floor(at.getTime() / MINUTE) * MINUTE);

/** "Leave by about 5:05 to arrive by 5:30" */
export function leaveByText({ at, about, late, arriveAt }: LeaveBy, arriveBy: Date): string {
  if (!late)
    return `Leave by ${about ? "about " : ""}${shortClock(at)} to arrive by ${shortClock(arriveBy)}`;
  const minutes = Math.round((arriveAt.getTime() - arriveBy.getTime()) / MINUTE);
  return `Leave now: you'd arrive about ${shortClock(arriveAt)}, ${minutes} min late`;
}
