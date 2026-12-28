import { addDays, atToronto, MINUTE, toronto } from "@/lib/time";
import type { AboutFile } from "@/scripts/timetable/about";

/** Early enough that few people notice, and after the last trips of the night before. */
const MORNING = 5 * 60;
const DAYS_BEFORE_THE_END = 3;
const RETRY = 60 * MINUTE;
/** A file that can't be read is downloaded this many times a day, and no more. */
const TRIES = 3;

export interface Looked {
  /** Null when the server has just started. */
  at: number | null;
  /** In a row. */
  failures: number;
}

/** The last day that both downloads cover. */
const lastDay = ({ surface, subway }: AboutFile) => [surface.to, subway.to].sort()[0] ?? "";

/**
 * Once every morning, and again an hour after a look that failed. A deploy brings a timetable with it, so
 * a server that has just started only looks when that one is about to end.
 */
export function isTimeToLook(looked: Looked, ours: AboutFile | null, now: number): boolean {
  const { date } = toronto(now);
  if (looked.at === null) return !ours || lastDay(ours) <= addDays(date, DAYS_BEFORE_THE_END);
  if (looked.failures % TRIES && now - looked.at >= RETRY) return true;
  const morning = atToronto(date, MORNING).getTime();
  return now >= morning && looked.at < morning;
}

export const isNewer = (theirs: AboutFile["changed"], ours: AboutFile | null): boolean =>
  !ours || theirs.surface !== ours.changed.surface || theirs.subway !== ours.changed.subway;

/** The TTC can publish the next period while the last one still runs. */
export const hasStarted = ({ surface }: AboutFile, now: number): boolean =>
  surface.from <= toronto(now).date;

export interface Counts {
  lines: number;
  stations: number;
  routes: number;
  stops: number;
  trips: number;
}

/** Fewer than these, and part of the timetable is missing. */
const LEAST: Counts = { lines: 5, stations: 100, routes: 150, stops: 7000, trips: 50_000 };

/** Why a new timetable can't be used, or null when it can. */
export function whyNot(
  { counts, about }: { counts: Counts; about: AboutFile },
  ours: AboutFile | null,
  now: number,
): string | null {
  for (const [what, least] of Object.entries(LEAST)) {
    const found = counts[what as keyof Counts];
    if (found < least) return `it has only ${found} ${what}`;
  }
  if (about.surface.to < toronto(now).date) return `it ended on ${about.surface.to}`;
  if (ours && about.surface.to < ours.surface.to) return `it ends before the one in use`;
  return null;
}
