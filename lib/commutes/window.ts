import { addDays, atToronto, MINUTE, minutesOf, toronto, weekdayOf } from "@/lib/time";
import type { CommuteInput } from "@/lib/types";

type Times = Pick<CommuteInput, "days" | "start" | "end">;

/** One day's trip. */
export interface Window {
  start: Date;
  end: Date;
  /** True once it has started and until it ends. */
  active: boolean;
  /** False when it starts on a later day. */
  today: boolean;
}

/** The trip that is on now, or the next one. An end at or before the start is on the next day. */
export function windowOf({ days, start, end }: Times, now: Date): Window {
  const today = toronto(now).date;
  const [from, to] = [minutesOf(start), minutesOf(end)];
  // Yesterday's trip may still be on, and the next one is at most a week away.
  for (let shift = -1; shift <= 7; shift++) {
    const date = addDays(today, shift);
    if (!days.includes(weekdayOf(date))) continue;
    const window = {
      start: atToronto(date, from),
      end: atToronto(date, to > from ? to : to + 1440),
    };
    if (!hasEnded(window.end, now)) {
      return { ...window, active: window.start <= now, today: shift <= 0 };
    }
  }
  throw new Error("a commute needs at least one day");
}

/** The last minute counts: a trip that ends at 9:00 is on until 9:01. */
const hasEnded = (end: Date, now: Date) => now.getTime() >= end.getTime() + MINUTE;

/** Notifications start this long before the trip does. */
export const LEAD_MINUTES = 60;

/** True from an hour before a trip starts until it ends. */
export function isWatched(times: Times, now: Date): boolean {
  return windowOf(times, now).start.getTime() - LEAD_MINUTES * MINUTE <= now.getTime();
}
