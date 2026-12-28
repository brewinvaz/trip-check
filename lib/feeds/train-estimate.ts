import type { Direction } from "@/lib/types";

/**
 * Where trains probably are. The TTC doesn't say, so it is worked out: a train due at a platform in 4
 * minutes is 4 scheduled minutes of track before it. Places are minutes from the start of the line,
 * in the direction of travel.
 */
export interface PostAnswer {
  /** Where the platform is. */
  place: number;
  /** The answer, in minutes from when it was given. */
  minutes: number[];
  at: number;
}

export interface Placed {
  lineId: string;
  directionId: Direction;
  place: number;
}

export interface Named extends Placed {
  id: string;
}

const MINUTE = 60_000;
/** Two estimates farther apart than this, in minutes, are two trains. */
const SAME = 3;

/** Which stations to ask, evenly along the line and always the last one. */
export function postsAlong(minutes: number[], count: number): number[] {
  const end = minutes.at(-1) ?? 0;
  const posts = Array.from({ length: count }, (_, i) => {
    const goal = (end * (i + 1)) / count;
    const away = minutes.map((minute) => Math.abs(minute - goal));
    return away.indexOf(Math.min(...away));
  });
  return [...new Set(posts)];
}

/**
 * The trains of one direction. Each platform is trusted for the stretch between the platform before it
 * and itself, so that no train is counted twice.
 */
export function placesOf(answers: PostAnswer[], now: number): number[] {
  const posts = [...answers].sort((a, b) => a.place - b.place);
  return posts.flatMap(({ place, minutes, at }, i) => {
    // Further back than the first station, a train hasn't left yet.
    const before = posts[i - 1]?.place ?? -Number.EPSILON;
    return minutes
      .map((wait) => place - wait + (now - at) / MINUTE)
      .filter((train) => train > before && train <= place);
  });
}

/**
 * Keeps the names of the trains that were on one line, one way, a moment ago. Trains can't pass each
 * other, so of all the ways to pair them in order, this takes the one that moves them the least.
 */
function pairUp(before: Named[], now: Placed[]): Map<Placed, Named> {
  const old = [...before].sort((a, b) => a.place - b.place);
  const found = [...now].sort((a, b) => a.place - b.place);
  type Way = { cost: number; pairs: [Placed, Named][] };
  // For each number of earlier trains used so far, the best way to name the trains up to this one.
  let ways: Way[] = [{ cost: 0, pairs: [] }, ...old.map(() => ({ cost: 0, pairs: [] }))];
  for (const train of found) {
    const next: Way[] = [];
    ways.forEach((way, used) => {
      const options: Way[] = [{ cost: way.cost + SAME, pairs: way.pairs }];
      const skipped = next[used - 1];
      if (skipped) options.push(skipped);
      const [last, name] = [ways[used - 1], old[used - 1]];
      if (last && name) {
        const cost = last.cost + Math.abs(name.place - train.place);
        options.push({ cost, pairs: [...last.pairs, [train, name]] });
      }
      next.push(options.reduce((best, one) => (one.cost < best.cost ? one : best)));
    });
    ways = next;
  }
  return new Map(ways.at(-1)?.pairs);
}

/** Keeps the name of a train that was near the same place a moment ago, so the map can move it. */
export function nameTrains(before: Named[], now: Placed[], newId: () => string): Named[] {
  const way = ({ lineId, directionId }: Placed) => `${lineId} ${directionId}`;
  const names = new Map(
    [...new Set(now.map(way))].flatMap((one) => [
      ...pairUp(
        before.filter((train) => way(train) === one),
        now.filter((train) => way(train) === one),
      ),
    ]),
  );
  return now.map((train) => ({ ...train, id: names.get(train)?.id ?? newId() }));
}

/** The stations that a train still has to reach, and in how many minutes. */
export function stationsAhead(place: number, stationIds: string[], minutes: number[]) {
  return stationIds.flatMap((id, n) => {
    const wait = (minutes[n] ?? 0) - place;
    return wait >= 0 ? [{ id, wait }] : [];
  });
}
