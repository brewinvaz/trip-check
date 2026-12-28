import { MINUTE, shortClock } from "@/lib/time";
import type { CommuteInput, Walk } from "@/lib/types";
import { windowOf } from "./window";

/** Getting from one platform or stop to the next. A walk between two rides is counted instead. */
const CHANGE = 3;

type Guess = (at: Date) => Promise<number | null>;

export interface TimedRide {
  kind: "ride";
  /** Minutes from now until the next live departures, soonest first. */
  coming: number[];
  /** False when it isn't coming, isn't live or is disrupted: nobody can say when you'd get past it. */
  open: boolean;
  /** Minutes on board, from the timetable, for a ride at about that time. */
  onBoard: Guess;
  /** The usual minutes between two trips at about that time. */
  usualGap: Guess;
}

export interface RideTimes {
  /** Minutes from now until you'd be there. */
  there: number;
  /** Minutes from when you'd be there until the next live departures. */
  next: number[];
  /** The usual minutes between trips, when live times don't reach that far. */
  every: number | null;
  minutes: number | null;
}

export interface Followed {
  /** One for each ride. Null after one that can't be timed. */
  rides: (RideTimes | null)[];
  /** To the nearest minute, so that every place on a screen says the same. */
  arriveAt: Date | null;
}

const toMinute = (at: Date) => new Date(Math.round(at.getTime() / MINUTE) * MINUTE);

/** Goes through the trip step by step, counting in minutes from now. */
export async function followTrip(
  steps: (TimedRide | Walk)[],
  leaveAt: Date,
  now: Date,
): Promise<Followed> {
  const moment = (minutes: number) => new Date(now.getTime() + minutes * MINUTE);
  const rides: Followed["rides"] = [];
  let at: number | null = (leaveAt.getTime() - now.getTime()) / MINUTE;
  for (const [i, step] of steps.entries()) {
    if (at === null) {
      if (step.kind === "ride") rides.push(null);
      continue;
    }
    if (step.kind === "walk") {
      at += step.minutes;
      continue;
    }
    if (steps[i - 1]?.kind === "ride") at += CHANGE;
    const there: number = at;
    // In whole milliseconds, because parts of a minute don't add up exactly.
    const waits = step.coming
      .map((minutes) => Math.round((minutes - there) * MINUTE) / MINUTE)
      .filter((wait) => wait >= 0);
    const every: number | null =
      step.open && waits.length === 0 ? await step.usualGap(moment(there)) : null;
    // Without a live time, half the usual gap is the wait to expect.
    const wait = waits[0] ?? (every === null ? null : every / 2);
    const boards: number | null = wait === null ? null : there + wait;
    const minutes: number | null = await step.onBoard(moment(boards ?? there));
    rides.push({ there, next: waits.map(Math.floor), every, minutes });
    at = step.open && boards !== null && minutes !== null ? boards + minutes : null;
  }
  return { rides, arriveAt: at === null ? null : toMinute(moment(at)) };
}

export interface Leaving {
  leaveAt: Date;
  /** True when that is the usual time, still to come. False when it is now. */
  usual: boolean;
  /** Null outside the trip's own days and hours. */
  arriveBy: Date | null;
}

/** Before today's trip it counts from the usual time, and after that from now. */
export function leavingFor(
  times: Pick<CommuteInput, "days" | "start" | "end">,
  now: Date,
): Leaving {
  const { start, end, active, today } = windowOf(times, now);
  const usual = today && !active;
  return { leaveAt: usual ? start : now, usual, arriveBy: today ? end : null };
}

/** "Leave at 8:00 and you'd arrive about 8:47, 13 min early" */
export function arrivalText({ leaveAt, usual, arriveBy }: Leaving, arriveAt: Date): string {
  const leave = usual ? `Leave at ${shortClock(leaveAt)}` : "Leave now";
  const about = `${leave} and you'd arrive about ${shortClock(arriveAt)}`;
  if (!arriveBy) return about;
  const early = (arriveBy.getTime() - arriveAt.getTime()) / MINUTE;
  if (early === 0) return `${about}, right on time`;
  return `${about}, ${Math.abs(early)} min ${early > 0 ? "early" : "late"}`;
}
