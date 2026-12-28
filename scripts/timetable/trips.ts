import type { Zip } from "./download.ts";

/** The stops of a trip, with the seconds since its start. Many trips share one. */
export interface Pattern {
  stops: string[];
  seconds: number[];
}

export interface Timed {
  /** Seconds after midnight of the service day. It can pass 24 hours. */
  start: number;
  pattern: Pattern;
}

export interface Trip extends Timed {
  id: string;
  routeId: string;
  directionId: 0 | 1;
  towards: string;
  /** The dates it runs on. */
  dates: Set<string>;
}

const COLUMNS = "trip_id,arrival_time,departure_time,stop_id,stop_sequence";

function secondsOf(time: string): number {
  const [hours = 0, minutes = 0, seconds = 0] = time.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

/** When each wanted trip calls at its stops. `nameStop` turns the file's stop id into ours. */
export async function readTimes(
  zip: Zip,
  wanted: { has: (tripId: string) => boolean },
  nameStop: (id: string) => string,
): Promise<Map<string, Timed>> {
  const trips = new Map<string, Timed>();
  const patterns = new Map<string, Pattern>();
  let header = true;
  let trip = "";
  let keep = false;
  let order = 0;
  let start = 0;
  let stops: string[] = [];
  let seconds: number[] = [];

  const finish = () => {
    if (!keep) return;
    if (trips.has(trip)) throw new Error(`Trip ${trip} is in two places`);
    const key = `${stops} ${seconds}`;
    const pattern = patterns.get(key) ?? { stops, seconds };
    patterns.set(key, pattern);
    trips.set(trip, { start, pattern });
  };

  for await (const lines of zip.lines("stop_times.txt")) {
    for (const line of lines) {
      if (header) {
        if (!line.startsWith(COLUMNS)) throw new Error(`stop_times.txt has changed: ${line}`);
        header = false;
        continue;
      }
      const [id = "", time = "", , stop = "", sequence = ""] = line.split(",", 5);
      if (id !== trip) {
        finish();
        trip = id;
        keep = wanted.has(id);
        order = -1;
        start = secondsOf(time);
        stops = [];
        seconds = [];
      }
      if (!keep) continue;
      if (Number(sequence) <= order) throw new Error(`Trip ${trip} has its stops out of order`);
      order = Number(sequence);
      stops.push(nameStop(stop));
      seconds.push(secondsOf(time) - start);
    }
  }
  finish();
  return trips;
}

const DAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

/** The dates each service runs on, such as "2026-12-28". */
export async function readDates(zip: Zip): Promise<Map<string, Set<string>>> {
  const dates = new Map<string, Set<string>>();
  const dashed = (day: string) => `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}`;
  const columns = ["service_id", "start_date", "end_date", ...DAYS] as const;
  for (const row of await zip.rows("calendar.txt", columns)) {
    const runs = new Set<string>();
    const end = Date.parse(dashed(row.end_date));
    for (let day = Date.parse(dashed(row.start_date)); day <= end; day += 86_400_000) {
      const date = new Date(day);
      if (row[DAYS[date.getUTCDay()] ?? "sunday"] === "1")
        runs.add(date.toISOString().slice(0, 10));
    }
    dates.set(row.service_id, runs);
  }
  const changes = ["service_id", "date", "exception_type"] as const;
  for (const row of await zip.rows("calendar_dates.txt", changes)) {
    const runs = dates.get(row.service_id) ?? new Set();
    dates.set(row.service_id, runs);
    if (row.exception_type === "1") runs.add(dashed(row.date));
    else runs.delete(dashed(row.date));
  }
  return dates;
}

export const middle = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

export const count = <T>(counts: Map<T, number>, value: T) =>
  counts.set(value, (counts.get(value) ?? 0) + 1);

export const commonest = <T>(counts: Map<T, number>): T | undefined =>
  [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
