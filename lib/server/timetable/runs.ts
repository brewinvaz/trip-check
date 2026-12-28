import type { Direction } from "@/lib/types";

/** Stops that some trips of a route make, in order, as numbers. */
export interface Run {
  directionId: Direction;
  towards: string;
  stops: ArrayLike<number> & { at(index: number): number | undefined };
  /** How many timings it has, which tells how common it is. */
  patterns: number;
}

/**
 * How many of the wanted stops a run makes, in the same order. Half a stop more when it ends in the
 * same place, and one more when the first of them has the same number in the trip.
 */
function scoreOf({ stops }: Run, wanted: number[], first: number | undefined): number {
  let made = 0;
  let from = 0;
  let start = -1;
  for (const stop of wanted) {
    let at = from;
    while (at < stops.length && stops[at] !== stop) at++;
    if (at === stops.length) continue;
    if (!made) start = at;
    made++;
    from = at + 1;
  }
  if (!made) return 0;
  return made + (stops.at(-1) === wanted.at(-1) ? 0.5 : 0) + (start + 1 === first ? 1 : 0);
}

/** The run that fits best, when it makes at least half of the stops. Common ones win a tie. */
export function bestRun(runs: Run[], wanted: number[], first?: number): Run | null {
  let best: Run | null = null;
  let most = wanted.length / 2;
  for (const run of runs) {
    const score = scoreOf(run, wanted, first);
    if (score <= most) continue;
    best = run;
    most = score;
  }
  return best;
}
