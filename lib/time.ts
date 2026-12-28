/** People only ever see Toronto time. */
const ZONE = "America/Toronto";

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
const clockFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const longDay = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, weekday: "long" });
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  month: "short",
  day: "numeric",
});

export const MINUTE = 60_000;
export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export interface TorontoTime {
  /** "2026-12-28" */
  date: string;
  hour: number;
  minute: number;
  second: number;
  /** Minutes since midnight. */
  minutes: number;
  /** 1 is Monday, 7 is Sunday. */
  weekday: number;
}

export function toronto(at: Date | string | number = new Date()): TorontoTime {
  const found: Record<string, string> = {};
  for (const { type, value } of parts.formatToParts(new Date(at))) found[type] = value;
  const date = `${found.year}-${found.month}-${found.day}`;
  const hour = Number(found.hour);
  const minute = Number(found.minute);
  return {
    date,
    hour,
    minute,
    second: Number(found.second),
    minutes: hour * 60 + minute,
    weekday: weekdayOf(date),
  };
}

export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * The moment a Toronto date and a number of minutes after midnight name. Minutes can pass 1440, as
 * timetable times do.
 */
export function atToronto(date: string, minutes: number): Date {
  const day = addDays(date, Math.floor(minutes / 1440));
  const left = ((minutes % 1440) + 1440) % 1440;
  const wall = Date.parse(`${day}T00:00:00Z`) + left * MINUTE;
  let guess = wall + 5 * 60 * MINUTE;
  for (let i = 0; i < 2; i++) {
    const seen = toronto(guess);
    guess +=
      wall - (Date.parse(`${seen.date}T00:00:00Z`) + seen.minutes * MINUTE + seen.second * 1000);
  }
  return new Date(guess);
}

/** "08:30" to 510. */
export function minutesOf(time: string): number {
  const [hour = "0", minute = "0"] = time.split(":");
  return Number(hour) * 60 + Number(minute);
}

/** "8:47 am" */
export function clock(at: Date | string | number): string {
  return clockFormat
    .format(new Date(at))
    .replace(/\u202f/g, " ")
    .replace(/\./g, "")
    .toLowerCase();
}

/** "8:47", for places where morning or evening is clear. */
export const shortClock = (at: Date | string | number) => clock(at).replace(/ [ap]m$/, "");

/** "Monday" */
export const dayName = (at: Date | string | number) => longDay.format(new Date(at));

/** "Dec 28" */
export const dayAndMonth = (at: Date | string | number) =>
  dateFormat.format(new Date(at)).replace(".", "");

/** With its part of a minute, for adding up. Whole minutes are only for showing. */
export const exactMinutesUntil = (at: string, now: number) => (Date.parse(at) - now) / MINUTE;

/** Whole minutes from now, never below 0. */
export const minutesUntil = (at: string, now = Date.now()) =>
  Math.max(0, Math.floor((Date.parse(at) - now) / MINUTE));

/** "8 s ago", "3 min ago" */
export function ago(at: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(at)) / 1000));
  if (seconds < 60) return `${seconds} s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  return `at ${clock(at)}`;
}
