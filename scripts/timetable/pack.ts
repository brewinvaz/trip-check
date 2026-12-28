import type { Pattern, Trip } from "./trips.ts";

/** Every trip, as columns of numbers that are small on disk and in memory. */
export interface TripsFile {
  stops: string[];
  towards: string[];
  /** For each download, the numbers of the services that run on each date. Their dates can differ. */
  running: Record<string, number[]>[];
  /** Pattern n covers `length[n]` items of `stop` and `seconds`. */
  patterns: { length: number[]; stop: number[]; seconds: number[] };
  /** Where each route and direction starts in `trips`, in order. The key looks like "504 0". */
  groups: { key: string; from: number }[];
  /** Soonest first within a group. */
  trips: {
    id: number[];
    start: number[];
    towards: number[];
    service: number[];
    pattern: number[];
  };
}

/** Numbers things in the order they turn up. */
class Numbered<T> {
  readonly #at = new Map<T, number>();
  of(value: T): number {
    const known = this.#at.get(value) ?? this.#at.size;
    this.#at.set(value, known);
    return known;
  }
  get all(): T[] {
    return [...this.#at.keys()];
  }
}

export function packTrips(...downloads: Trip[][]): TripsFile {
  const trips = downloads.flat();
  const stops = new Numbered<string>();
  const towards = new Numbered<string>();
  const services = new Numbered<Set<string>>();
  const patterns = new Numbered<Pattern>();
  const groups: TripsFile["groups"] = [];
  const columns: TripsFile["trips"] = { id: [], start: [], towards: [], service: [], pattern: [] };

  for (const [key, group] of Map.groupBy(trips, (t) => `${t.routeId} ${t.directionId}`)) {
    groups.push({ key, from: columns.id.length });
    for (const trip of group.sort((a, b) => a.start - b.start)) {
      columns.id.push(Number(trip.id));
      columns.start.push(trip.start);
      columns.towards.push(towards.of(trip.towards));
      columns.service.push(services.of(trip.dates));
      columns.pattern.push(patterns.of(trip.pattern));
    }
  }

  const running = downloads.map((download) => {
    const byDate: Record<string, number[]> = {};
    for (const days of new Set(download.map((trip) => trip.dates))) {
      for (const day of days) {
        byDate[day] ??= [];
        byDate[day].push(services.of(days));
      }
    }
    return byDate;
  });
  const packed = {
    length: patterns.all.map((pattern) => pattern.stops.length),
    stop: patterns.all.flatMap((pattern) => pattern.stops.map((stop) => stops.of(stop))),
    seconds: patterns.all.flatMap((pattern) => pattern.seconds),
  };
  return {
    stops: stops.all,
    towards: towards.all,
    running,
    patterns: packed,
    groups,
    trips: columns,
  };
}
