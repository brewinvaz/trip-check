import {
  addDays,
  clock,
  DAY_NAMES,
  dayName,
  MINUTE,
  minutesOf,
  shortClock,
  toronto,
} from "@/lib/time";
import type { CommuteInput, Mode, OtherWay, RideReport, Step, Verdict } from "@/lib/types";

export const WEEKDAYS = [1, 2, 3, 4, 5];

export function greeting(at: number): string {
  const { hour } = toronto(at);
  if (hour >= 4 && hour < 12) return "Good morning";
  return hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
}

/** "08:00" to "8:00 am" */
export function clockOf(time: string): string {
  const minutes = minutesOf(time);
  const hour = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, "0");
  return `${hour % 12 || 12}:${rest} ${hour < 12 ? "am" : "pm"}`;
}

export const isOvernight = ({ start, end }: Pick<CommuteInput, "start" | "end">) =>
  Boolean(start && end) && end < start;

/** "Weekdays", "Monday" or "Mon, Wed and Fri" */
export function daysText(days: number[]): string {
  const key = [...days].sort((a, b) => a - b).join("");
  if (key === "1234567") return "Every day";
  if (key === "12345") return "Weekdays";
  if (key === "67") return "Weekends";
  const names = DAY_NAMES.filter((_, n) => days.includes(n + 1));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join("");
}

export const timesText = ({ start, end }: Pick<CommuteInput, "start" | "end">) =>
  `${clockOf(start)} to ${clockOf(end)}`;

/** "today", "tomorrow" or "on Monday" */
function dayFrom(at: string, now: number): string {
  const { date } = toronto(at);
  const today = toronto(now).date;
  if (date === today) return "today";
  return date === addDays(today, 1) ? "tomorrow" : `on ${dayName(at)}`;
}

/** "On now", "Today at 5:00 pm" or "Monday at 8:00 am" */
export function whenText({ active, startsAt }: Verdict, now: number): string {
  if (active || Date.parse(startsAt) <= now) return "On now";
  const day = dayFrom(startsAt, now).replace(/^on /, "");
  return `${day[0]?.toUpperCase()}${day.slice(1)} at ${clock(startsAt)}`;
}

/** What people call a route: "504" or "Line 2" */
export const routeWord = ({ routeId, mode }: { routeId: string; mode: Mode }) =>
  mode === "subway" ? `Line ${routeId}` : routeId;

/** "The next 504 is scheduled for 5:12 am tomorrow." */
export function scheduledText({ nextScheduled }: Verdict, now: number): string | null {
  if (!nextScheduled) return null;
  const { routeId, at } = nextScheduled;
  const day = dayFrom(at, now);
  return `The next ${routeId} is scheduled for ${clock(at)}${day === "today" ? "" : ` ${day}`}.`;
}

/** The latest time to leave, then when they'd arrive if they left now. Two lines, late or not. */
export function leaveLines(
  { arrival, leaveBy }: Verdict,
  { end }: Pick<CommuteInput, "end">,
  now: number,
): string[] {
  if (!arrival) return [];
  // An answer that is no longer fresh, such as on a phone without a connection, can't hold anyone back.
  if (!leaveBy || Date.parse(leaveBy.at) + MINUTE <= now) return [arrival.text];
  // "51 min early" is what the first line says already, and without it both fit on a phone.
  if (!leaveBy.late) return [leaveBy.text, arrival.text.split(",")[0] ?? ""];
  return [leaveBy.text, `It's too late to arrive by ${clockOf(end).slice(0, -3)}`];
}

/** How to go another way, in three short sentences. */
export function otherWayText(way: OtherWay): { take: string; off: string; times: string } {
  const { routeId, from, to, walkBefore, walkAfter, departs, arrives } = way;
  const walk = (minutes: number) => (minutes ? `, ${minutes}\u00a0min\u00a0walk` : "");
  return {
    take: `Take the ${routeId} from ${from.name}${walk(walkBefore)}.`,
    off: `Get off at ${to.name}${walk(walkAfter)}.`,
    times: `Leaves ${shortClock(departs)}, there about ${shortClock(arrives)}`,
  };
}

export interface Departures {
  first: string;
  /** "min", unless the first one says it all by itself. */
  unit: string;
  /** "then 9, 17 min" */
  later: string | null;
}

/** Over an hour away is a clock time, because nobody counts to 75. More that are due now add nothing. */
export function departures(next: number[], from: string): Departures | null {
  const [first, ...rest] = next;
  if (first === undefined) return null;
  const far = (minutes: number) => shortClock(Date.parse(from) + minutes * MINUTE);
  const two = rest.filter((minutes) => minutes >= 1).slice(0, 2);
  const near = two.every((minutes) => minutes <= 60);
  const each = two.map((minutes) => (minutes > 60 ? far(minutes) : `${minutes} min`));
  return {
    first: first < 1 ? "Due" : first > 60 ? far(first) : String(first),
    unit: first < 1 || first > 60 ? "" : "min",
    later: two.length ? `then ${near ? `${two.join(", ")} min` : each.join(", ")}` : null,
  };
}

/** "Vaughan Metropolitan Centre" is how the timetable says it. People say "Vaughan". */
export const shortTowards = (towards: string) => towards.replace(/ Metropolitan Centre$/, "");

/** "about 8:47", rounded as the sentence about it is. */
export const aboutClock = (at: string) =>
  `about ${shortClock(Math.round(Date.parse(at) / MINUTE) * MINUTE)}`;

/** "Walk 6 min to Office", or "from Home" when the trip starts with it. */
export function walkText(walk: { minutes: number; place: string | null }, first: boolean): string {
  return `Walk ${walk.minutes} min${walk.place ? ` ${first ? "from" : "to"} ${walk.place}` : ""}`;
}

/** Each step beside its live report. Reports only cover the rides. */
export function withReports(
  steps: Step[],
  rides: RideReport[],
): { step: Step; report: RideReport | null }[] {
  const left = [...rides];
  return steps.map((step) => ({
    step,
    report: step.kind === "ride" ? (left.shift() ?? null) : null,
  }));
}

/** The whole trip in one sentence, for screen readers. */
export function tripText(steps: Step[], rides: RideReport[]): string {
  const parts = withReports(steps, rides).map(({ step, report }) => {
    if (step.kind === "walk") return `walk ${step.minutes} min`;
    const trouble = report?.trouble ? ` (${report.trouble})` : "";
    return `${routeWord(step)}${trouble}`;
  });
  return `Your trip: ${parts.join(", then ")}`;
}

/** "50 m away" or "1.1 km away". A phone can't tell closer than about 10 m. */
export function awayText(metres: number): string {
  const tens = Math.round(metres / 10) * 10;
  return tens < 1000 ? `${tens} m away` : `${(metres / 1000).toFixed(1)} km away`;
}
