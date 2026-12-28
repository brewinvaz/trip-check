import { MINUTE } from "@/lib/time";
import type { OtherWay } from "@/lib/types";

/** Streets aren't straight, so the walk is a quarter longer than the line between two places. */
const AROUND = 1.25;
const METRES_A_MINUTE = 80;
/** Waiting longer than this isn't a way around. */
const SOON = 30;
/** Live times move, so there is a minute to spare for catching it. */
const SPARE = 1;

export const walkMinutes = (metres: number): number =>
  Math.ceil((metres * AROUND) / METRES_A_MINUTE);

/** A ride on one bus or streetcar, with the walks at both ends. */
export type Way = Omit<OtherWay, "departs" | "arrives"> & { directionId: 0 | 1 };

/** When one vehicle leaves the first stop, and when it reaches the last one. In milliseconds. */
export interface Run {
  departs: number;
  arrives: number;
}

/**
 * The next vehicle of each way that you'd catch, the first to arrive first. `ready` is when you'd be
 * where the ride that is hit starts, and `onFoot` is how long it takes to walk all the way instead.
 */
export function inOrder(
  ways: { way: Way; runs: Run[] }[],
  ready: number,
  onFoot: number,
): { way: Way; departs: number; arrives: number }[] {
  return ways
    .flatMap(({ way, runs }) => {
      const there = ready + (way.walkBefore + SPARE) * MINUTE;
      const [next] = runs
        .filter(({ departs }) => departs >= there && departs <= ready + SOON * MINUTE)
        .sort((a, b) => a.departs - b.departs);
      if (!next) return [];
      const arrives = next.arrives + way.walkAfter * MINUTE;
      return arrives < ready + onFoot * MINUTE ? [{ way, departs: next.departs, arrives }] : [];
    })
    .sort((a, b) => a.arrives - b.arrives || a.way.walkBefore - b.way.walkBefore);
}
