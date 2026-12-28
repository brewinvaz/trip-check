import { lineOf } from "@/lib/lines";
import { addDays } from "@/lib/time";
import type { Direction } from "@/lib/types";
import type { TripsFile } from "@/scripts/timetable/pack";
import { dayStart, daysAround, servicesOn, stepOf } from "./days";
import { bestRun, type Run } from "./runs";

const NOON = 12 * 3600;
const DAY = 24 * 3600;

/** A trip leaving a stop. */
export interface Departure {
  /** Milliseconds, as in `Date.now()`. */
  at: number;
  towards: string;
  /** Seconds on board to the stop that was asked for, or to the end. */
  ride: number;
}

export interface TripSummary {
  routeId: string;
  directionId: Direction;
  towards: string;
  lastStopId: string;
}

/** About 190,000 trips in typed arrays: some 10 MB, where objects would take ten times that. */
export class TripTable {
  readonly #file: Pick<TripsFile, "stops" | "towards" | "running">;
  readonly #groups = new Map<string, { from: number; to: number }>();
  readonly #keys: string[];
  readonly #group: Uint16Array;
  readonly #start: Int32Array;
  readonly #towards: Uint16Array;
  readonly #service: Uint16Array;
  readonly #pattern: Uint32Array;
  readonly #from: Uint32Array;
  readonly #stop: Uint16Array;
  readonly #seconds: Int32Array;
  readonly #stopAt: Map<string, number>;
  readonly #ids: Uint32Array;
  readonly #byId: Uint32Array;
  readonly #runs = new Map<string, Run[]>();
  readonly #running = new Map<string, Set<number>>();

  constructor({ stops, towards, running, patterns, groups, trips }: TripsFile) {
    this.#file = { stops, towards, running };
    this.#start = Int32Array.from(trips.start);
    this.#towards = Uint16Array.from(trips.towards);
    this.#service = Uint16Array.from(trips.service);
    this.#pattern = Uint32Array.from(trips.pattern);
    this.#stop = Uint16Array.from(patterns.stop);
    this.#seconds = Int32Array.from(patterns.seconds);
    this.#stopAt = new Map(stops.map((id, i) => [id, i]));
    this.#from = new Uint32Array(patterns.length.length + 1);
    patterns.length.forEach((length, i) => {
      this.#from[i + 1] = (this.#from[i] ?? 0) + length;
    });

    this.#keys = groups.map(({ key }) => key);
    this.#group = new Uint16Array(trips.id.length);
    let surface = 0;
    groups.forEach(({ key, from }, i) => {
      const to = groups[i + 1]?.from ?? trips.id.length;
      this.#groups.set(key, { from, to });
      this.#group.fill(i, from, to);
      if (!lineOf(key.split(" ")[0] ?? "")) surface += to - from;
    });

    // Subway trips come from another download, so their ids could be those of a bus.
    this.#byId = new Uint32Array(surface);
    let next = 0;
    trips.id.forEach((_, i) => {
      const routeId = this.#keys[this.#group[i] ?? 0]?.split(" ")[0] ?? "";
      if (!lineOf(routeId)) this.#byId[next++] = i;
    });
    this.#byId.sort((a, b) => (trips.id[a] ?? 0) - (trips.id[b] ?? 0));
    this.#ids = this.#byId.map((i) => trips.id[i] ?? 0);
  }

  /** How many bus and streetcar trips there are. */
  get size(): number {
    return this.#ids.length;
  }

  #find(tripId: string): number | null {
    const wanted = Number(tripId);
    let low = 0;
    let high = this.#ids.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const id = this.#ids[mid] ?? 0;
      if (id === wanted) return this.#byId[mid] ?? null;
      if (id < wanted) low = mid + 1;
      else high = mid - 1;
    }
    return null;
  }

  trip(tripId: string): TripSummary | null {
    const i = this.#find(tripId);
    if (i === null) return null;
    const [routeId = "", direction] = (this.#keys[this.#group[i] ?? 0] ?? "").split(" ");
    const end = this.#from[(this.#pattern[i] ?? 0) + 1] ?? 0;
    return {
      routeId,
      directionId: direction === "1" ? 1 : 0,
      towards: this.#file.towards[this.#towards[i] ?? 0] ?? "",
      lastStopId: this.#file.stops[this.#stop[end - 1] ?? 0] ?? "",
    };
  }

  /** Every list of stops that trips of a route make, busiest first. */
  #runsOf(routeId: string): Run[] {
    let runs = this.#runs.get(routeId);
    if (runs) return runs;
    const found = new Map<string, Run>();
    for (const directionId of [0, 1] as const) {
      const { from, to } = this.#groups.get(`${routeId} ${directionId}`) ?? { from: 0, to: 0 };
      const oneTrip = new Map<number, number>();
      for (let i = from; i < to; i++) oneTrip.set(this.#pattern[i] ?? 0, i);
      for (const [pattern, i] of oneTrip) {
        const stops = this.#stop.subarray(this.#from[pattern], this.#from[pattern + 1]);
        const towards = this.#file.towards[this.#towards[i] ?? 0] ?? "";
        const key = `${directionId} ${towards} ${stops}`;
        const run = found.get(key) ?? { directionId, towards, stops, patterns: 0 };
        run.patterns++;
        found.set(key, run);
      }
    }
    runs = [...found.values()].sort((a, b) => b.patterns - a.patterns);
    this.#runs.set(routeId, runs);
    return runs;
  }

  /**
   * What a trip with an id from another timetable probably is, by the stops that it still has to make.
   * The TTC changes every id when a new period starts, sometimes before it publishes the timetable.
   */
  guess(routeId: string, stopIds: string[], first?: number): TripSummary | null {
    const run = bestRun(
      this.#runsOf(routeId),
      stopIds.map((id) => this.#stopAt.get(id) ?? -1),
      first,
    );
    if (!run) return null;
    const { directionId, towards, stops } = run;
    return { routeId, directionId, towards, lastStopId: this.#file.stops[stops.at(-1) ?? 0] ?? "" };
  }

  /** When a trip is due at a stop: the visit, and the day, that is closest to `near`. */
  due(tripId: string, stopId: string, near: Date): Date | null {
    const i = this.#find(tripId);
    const wanted = this.#stopAt.get(stopId);
    if (i === null || wanted === undefined) return null;
    const pattern = this.#pattern[i] ?? 0;
    const close = near.getTime();
    let best: number | null = null;
    for (let n = this.#from[pattern] ?? 0; n < (this.#from[pattern + 1] ?? 0); n++) {
      if (this.#stop[n] !== wanted) continue;
      const seconds = (this.#start[i] ?? 0) + (this.#seconds[n] ?? 0);
      for (const day of daysAround(stepOf(close))) {
        const at = dayStart(day) + seconds * 1000;
        if (best === null || Math.abs(at - close) < Math.abs(best - close)) best = at;
      }
    }
    return best === null ? null : new Date(best);
  }

  #runsOn(date: string): Set<number> {
    let services = this.#running.get(date);
    if (!services) {
      if (this.#running.size > 100) this.#running.clear();
      services = new Set(this.#file.running.flatMap((dates) => servicesOn(dates, date)));
      this.#running.set(date, services);
    }
    return services;
  }

  /** Where each pattern leaves the stop, and the seconds from there to `toId`. Nobody boards at the end. */
  #calls(stopId: string, toId?: string): (pattern: number) => { seconds: number; ride: number }[] {
    const wanted = this.#stopAt.get(stopId);
    const target = toId === undefined ? null : this.#stopAt.get(toId);
    const known = new Map<number, { seconds: number; ride: number }[]>();
    return (pattern) => {
      let calls = known.get(pattern);
      if (calls) return calls;
      calls = [];
      const last = (this.#from[pattern + 1] ?? 0) - 1;
      let end = target === null ? last : -1;
      for (let n = last; n >= (this.#from[pattern] ?? 0); n--) {
        if (this.#stop[n] === wanted && n < end) {
          const seconds = this.#seconds[n] ?? 0;
          calls.push({ seconds, ride: (this.#seconds[end] ?? 0) - seconds });
        }
        if (this.#stop[n] === target) end = n;
      }
      known.set(pattern, calls);
      return calls;
    };
  }

  /** The trips that leave a stop between two moments, soonest first. With `toId`, only those that go there. */
  departures(
    {
      routeId,
      directionId,
      stopId,
      toId,
    }: {
      routeId: string;
      directionId: Direction;
      stopId: string;
      toId?: string;
    },
    after: number,
    before: number,
  ): Departure[] {
    const group = this.#groups.get(`${routeId} ${directionId}`);
    if (!group) return [];
    const calls = this.#calls(stopId, toId);
    const found: Departure[] = [];
    for (const day of daysAround(stepOf(after))) {
      const start = dayStart(day);
      const services = this.#runsOn(day);
      for (let i = group.from; i < group.to; i++) {
        if (!services.has(this.#service[i] ?? -1)) continue;
        for (const { seconds, ride } of calls(this.#pattern[i] ?? 0)) {
          const at = start + ((this.#start[i] ?? 0) + seconds) * 1000;
          if (at < after || at > before) continue;
          found.push({ at, ride, towards: this.#file.towards[this.#towards[i] ?? 0] ?? "" });
        }
      }
    }
    return found.sort((a, b) => a.at - b.at);
  }

  /** When the first and last trips of a service day set out, or of the night that follows it. */
  hours(
    routeId: string,
    directionId: Direction,
    date: string,
    night = false,
  ): { first: Date; last: Date } | null {
    const group = this.#groups.get(`${routeId} ${directionId}`);
    if (!group) return null;
    // A night's trips are split between two service days, so it's read from noon to noon.
    const [from, to] = night ? [NOON, NOON + DAY] : [0, Number.POSITIVE_INFINITY];
    let first = Number.POSITIVE_INFINITY;
    let last = -1;
    for (const day of night ? [date, addDays(date, 1)] : [date]) {
      const services = this.#runsOn(day);
      const later = (dayStart(day) - dayStart(date)) / 1000;
      for (let i = group.from; i < group.to; i++) {
        const at = later + (this.#start[i] ?? 0);
        if (!services.has(this.#service[i] ?? -1) || at < from || at >= to) continue;
        first = Math.min(first, at);
        last = Math.max(last, at);
      }
    }
    if (last < 0) return null;
    const start = dayStart(date);
    return { first: new Date(start + first * 1000), last: new Date(start + last * 1000) };
  }
}
