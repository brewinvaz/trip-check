import { addDays, atToronto, MINUTE, toronto, weekdayOf } from "@/lib/time";

/** Working out Toronto time is slow, and the feeds ask thousands of times in a row. */
function remember<K, V>(make: (key: K) => V): (key: K) => V {
  const known = new Map<K, V>();
  return (key) => {
    let value = known.get(key);
    if (value === undefined) {
      if (known.size > 500) known.clear();
      value = make(key);
      known.set(key, value);
    }
    return value;
  };
}

/**
 * The moment a service day's times count from. It is 12 hours before noon and not midnight, so the
 * two are an hour apart on the days when the clocks change.
 */
export const dayStart = remember(
  (date: string) => atToronto(date, 12 * 60).getTime() - 12 * 60 * MINUTE,
);

const STEP = 10 * MINUTE;
const dateOf = remember((step: number) => toronto(step * STEP).date);

/** The service days that could be running, or start within a day. */
export const daysAround = remember((step: number) => {
  const today = dateOf(step);
  return [addDays(today, -1), today, addDays(today, 1)];
});

export const stepOf = (at: number) => Math.floor(at / STEP);

/** Trips after midnight belong to the day before. */
export function serviceDay(at: Date): string {
  const { date, minutes } = toronto(at);
  return minutes < 4 * 60 ? addDays(date, -1) : date;
}

const kindOf = (date: string) => Math.max(5, weekdayOf(date));

/**
 * The services on a date. The timetable covers a few weeks. Past its end, a day is like most of the
 * weekdays, Saturdays or Sundays that it does cover.
 */
export function servicesOn(dates: Record<string, number[]>, date: string): number[] {
  const known = dates[date];
  if (known) return known;
  const same = Object.keys(dates).filter((day) => kindOf(day) === kindOf(date));
  const groups = Map.groupBy(same, (day) => String(dates[day]));
  const [usual] = [...groups.values()].sort((a, b) => b.length - a.length);
  return dates[usual?.[0] ?? ""] ?? [];
}
