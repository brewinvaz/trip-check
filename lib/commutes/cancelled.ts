import { clock, exactMinutesUntil } from "@/lib/time";
import type { RideTimes } from "./arrival";
import type { RideState } from "./verdict";

/** Longer waits than this are news about another time. */
const SOON = 60;

/**
 * "504: the 5:10 pm is cancelled", when it would have been the next one to take. The verdict stays as
 * it is: the wait for the one after it already counts.
 */
export function cancelledNotes(rides: RideState[], times: (RideTimes | null)[], now: Date) {
  return rides.flatMap(({ plan, coming, cancelled = [] }, i) => {
    // The first ride's times count from now, and a later one's from when they'd be there.
    const there = i === 0 ? 0 : times[i]?.there;
    if (there === undefined) return [];
    const next = coming.find((minutes) => minutes >= there) ?? there + SOON;
    const missed = cancelled.find((at) => {
      const minutes = exactMinutesUntil(at, now.getTime());
      return minutes >= there && minutes < Math.min(next, there + SOON);
    });
    return missed ? [`${plan.label}: the ${clock(missed)} is cancelled`] : [];
  });
}
