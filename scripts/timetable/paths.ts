import type { LonLat } from "./shapes.ts";
import { commonest, count, middle, type Trip } from "./trips.ts";
import { readSign } from "./words.ts";

/** One way along a route, with the stops of all its branches. */
export interface PathFile {
  directionId: 0 | 1;
  name: string;
  towards: string;
  stopIds: string[];
  minutes: number[];
  shape: LonLat[];
  branches: LonLat[][];
  /** The stops that trips really make, in order, as places in `stopIds`. */
  runs: number[][];
}

export interface SurfaceTrip extends Trip {
  sign: string;
  shapeId: string;
}

interface Run {
  stops: string[];
  trips: SurfaceTrip[];
}

/** The different lists of stops, longest first, so that shorter ones are parts of it or branches. */
function runsOf(trips: SurfaceTrip[]): Run[] {
  return [...Map.groupBy(trips, (trip) => trip.pattern.stops.join(" ")).values()]
    .map((same) => ({ stops: same[0]?.pattern.stops ?? [], trips: same }))
    .sort((a, b) => b.stops.length - a.stops.length || b.trips.length - a.trips.length);
}

/**
 * Every stop once, with minutes from the first. The first run keeps its order. Stops of another
 * branch go before the stop where it joins, or at the end when it never does.
 */
export function mergeRuns(runs: { stops: string[]; minutes: number[] }[]): {
  stopIds: string[];
  minutes: number[];
} {
  const order: string[] = [];
  const at = new Map<string, number>();
  for (const { stops, minutes } of runs) {
    const known = stops.findIndex((stop) => at.has(stop));
    const shift = known < 0 ? 0 : (at.get(stops[known] ?? "") ?? 0) - (minutes[known] ?? 0);
    let waiting: string[] = [];
    stops.forEach((stop, i) => {
      if (!at.has(stop)) {
        waiting.push(stop);
        at.set(stop, (minutes[i] ?? 0) + shift);
      } else if (waiting.length && !waiting.includes(stop)) {
        order.splice(order.indexOf(stop), 0, ...waiting);
        waiting = [];
      }
    });
    order.push(...waiting);
  }
  const first = Math.min(...at.values());
  return { stopIds: order, minutes: order.map((stop) => tenth((at.get(stop) ?? 0) - first)) };
}

const tenth = (minutes: number) => Math.round(minutes * 10) / 10;

function minutesOf({ stops, trips }: Run): number[] {
  const day = trips.filter(({ start }) => start >= 9 * 3600 && start < 18 * 3600);
  const timed = day.length ? day : trips;
  return stops.map((_, i) => middle(timed.map((trip) => trip.pattern.seconds[i] ?? 0)) / 60);
}

/** The shapes that pass every stop, the longest first. */
function shapesOf(runs: Run[]): string[] {
  const covered = new Set<string>();
  const shapes = new Set<string>();
  for (const { stops, trips } of runs) {
    if (stops.every((stop) => covered.has(stop))) continue;
    for (const stop of stops) covered.add(stop);
    const drawn = new Map<string, number>();
    for (const { shapeId } of trips) count(drawn, shapeId);
    shapes.add(commonest(drawn) ?? "");
  }
  return [...shapes];
}

export type PathDraft = Omit<PathFile, "shape" | "branches"> & { shapeIds: string[] };

export function pathOf(directionId: 0 | 1, trips: SurfaceTrip[]): PathDraft {
  const all = runsOf(trips);
  // A handful of trips to or from a garage would add stops that riders can't count on.
  const usual = all.filter((run) => run.trips.length >= Math.max(2, trips.length * 0.02));
  const runs = usual.length ? usual : all;

  const ways = new Map<string, number>();
  for (const { sign } of trips) count(ways, readSign(sign).way);
  const name = commonest(ways) ?? "";
  const ends = new Map<string, number>();
  for (const { sign, towards } of trips) {
    if (readSign(sign).way === name && !/short turn/i.test(sign)) count(ends, towards);
  }

  const merged = mergeRuns(runs.map((run) => ({ stops: run.stops, minutes: minutesOf(run) })));
  const place = new Map(merged.stopIds.map((stop, i) => [stop, i]));
  return {
    directionId,
    name: name || (directionId ? "Other way" : "One way"),
    towards: commonest(ends) ?? trips[0]?.towards ?? "",
    ...merged,
    runs: runs.map((run) => run.stops.flatMap((stop) => place.get(stop) ?? [])),
    shapeIds: shapesOf(runs),
  };
}
