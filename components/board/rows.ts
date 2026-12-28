import { minutesUntil } from "@/lib/time";
import type { Mode, StationAnswer, StopAnswer } from "@/lib/types";
import { clockOrDay, stillComing } from "../places/arrivals";
import { leaving } from "../places/stations";

export interface BoardRow {
  key: string;
  id: string;
  mode: Mode;
  towards: string;
  /** Minutes from now, soonest first. Empty when only the timetable knows. */
  minutes: number[];
  /** A clock time from the timetable, for a route with nothing live. */
  scheduled: string | null;
  note: string | null;
}

const MOST_ROWS = 6;
const MOST_TIMES = 3;

/** One row for each place that each route goes to: what is live first, then what is only scheduled. */
export function stopRows({ arrivals, scheduled, routes }: StopAnswer, now: number): BoardRow[] {
  const rows = new Map<string, BoardRow>();
  for (const { routeId, mode, towards, at } of stillComing(arrivals, now)) {
    const key = `${routeId}:${towards}`;
    const row = rows.get(key) ?? {
      ...{ key, id: routeId, mode, towards },
      ...{ minutes: [], scheduled: null, note: null },
    };
    const minutes = minutesUntil(at, now);
    if (row.minutes.length < MOST_TIMES && !row.minutes.includes(minutes))
      row.minutes.push(minutes);
    rows.set(key, row);
  }
  const later = scheduled.flatMap(({ routeId, towards, times }): (BoardRow & { at: string })[] => {
    const at = times.find((time) => Date.parse(time) > now);
    if (!at) return [];
    const mode = routes.find(({ id }) => id === routeId)?.mode ?? "bus";
    const key = `${routeId}:${towards}:scheduled`;
    const time = clockOrDay(at, now);
    return [{ key, id: routeId, mode, towards, minutes: [], scheduled: time, note: null, at }];
  });
  later.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return [...rows.values(), ...later].slice(0, MOST_ROWS);
}

/** One row for each direction that trains leave in. */
export const stationRows = ({ trains, station }: StationAnswer): BoardRow[] =>
  leaving(trains, station)
    .slice(0, MOST_ROWS)
    .map(({ platform, feed, minutes }) => ({
      key: platform.code,
      id: platform.lineId,
      mode: "subway",
      towards: platform.towards,
      minutes: feed.state === "live" ? minutes.slice(0, MOST_TIMES) : [],
      scheduled: null,
      note: feed.state === "live" ? (minutes.length ? null : "No trains due") : "No live times",
    }));
