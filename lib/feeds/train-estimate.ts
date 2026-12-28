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
/** Two estimates this close, in minutes, are the same train. */
const SAME = 1.5;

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

/** Keeps the name of a train that was close to the same place a moment ago, so the map can move it. */
export function nameTrains(before: Named[], now: Placed[], newId: () => string): Named[] {
  const free = new Set(before);
  return now.map((train) => {
    const [match] = [...free]
      .filter((old) => old.lineId === train.lineId && old.directionId === train.directionId)
      .filter((old) => Math.abs(old.place - train.place) <= SAME)
      .sort((a, b) => Math.abs(a.place - train.place) - Math.abs(b.place - train.place));
    if (match) free.delete(match);
    return { ...train, id: match?.id ?? newId() };
  });
}
