import { addDays, atToronto, minutesOf, toronto } from "@/lib/time";
import type { LonLat, RoadClosure } from "@/lib/types";

/** One entry of the City's road restrictions. Its times are milliseconds, written as text. */
export interface CityClosure {
  id?: string;
  road?: string | null;
  fromRoad?: string | null;
  toRoad?: string | null;
  atRoad?: string | null;
  description?: string | null;
  type?: string | null;
  currImpact?: string | null;
  maxImpact?: string | null;
  expired?: number;
  startTime?: string | null;
  endTime?: string | null;
  lastUpdated?: string | null;
  geoPolyline?: string | null;
  scheduleMonday?: string | null;
  scheduleTuesday?: string | null;
  scheduleWednesday?: string | null;
  scheduleThursday?: string | null;
  scheduleFriday?: string | null;
  scheduleSaturday?: string | null;
  scheduleSunday?: string | null;
  scheduleEveryday?: string | null;
}

const DAYS = [
  "scheduleMonday",
  "scheduleTuesday",
  "scheduleWednesday",
  "scheduleThursday",
  "scheduleFriday",
  "scheduleSaturday",
  "scheduleSunday",
] as const;

const DAY = 24 * 60;

/** Minutes after midnight. "21:00-05:00" ends the next day, and "07:00-07:00" is a whole day. */
function hoursOf(text: string): { from: number; to: number } {
  const [start = "00:00", end = "23:59"] = text.split("-").map((time) => time.trim());
  const from = minutesOf(start);
  const to = end === "23:59" ? DAY : minutesOf(end);
  return { from, to: to <= from ? to + DAY : to };
}

/** Whether work is on at `now`, and when it stops for the day. Work with no hours never stops. */
export function workingUntil(closure: CityClosure, now: number): { on: boolean; until?: number } {
  if (!closure.scheduleEveryday && !DAYS.some((day) => closure[day])) return { on: true };
  const { date, weekday } = toronto(now);
  for (const back of [0, 1]) {
    const day = DAYS[(weekday - 1 - back + 7) % 7] ?? "scheduleMonday";
    const text = closure.scheduleEveryday ?? closure[day];
    if (!text) continue;
    const { from, to } = hoursOf(text);
    const start = addDays(date, -back);
    const until = atToronto(start, to).getTime();
    if (now < atToronto(start, from).getTime() || now >= until) continue;
    return to - from >= DAY ? { on: true } : { on: true, until };
  }
  return { on: false };
}

const COMPASS: Record<string, string> = { N: "North", S: "South", E: "East", W: "West" };

/** "Queen St W" is "Queen St West" everywhere else in the app. */
const street = (name: string) =>
  name.trim().replace(/ ([NSEW])$/, (_, letter: string) => ` ${COMPASS[letter]}`);

/**
 * "at Yonge St" or "between Huron St and St George St". Lanes and walkways only have codes, such as
 * "Ln E Pape S Danforth", so they are left out.
 */
function placeOf({ fromRoad, toRoad, atRoad }: CityClosure): string | null {
  const names = [atRoad, fromRoad, toRoad].flatMap((name) =>
    name && !/^(Ln|Ww) /.test(name) ? [street(name)] : [],
  );
  const [first, second] = new Set(names);
  if (!first) return null;
  return second ? `between ${first} and ${second}` : `at ${first}`;
}

const LONGEST = 140;

/** The first sentence, without the name of the office that wrote it. */
export function reasonOf(description: string | null | undefined): string | null {
  const text = (description ?? "")
    .replace(/^Toronto-TMC:\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (/^https?:/.test(text)) return null;
  const rest = text.slice(1);
  const calm = text.charAt(0).toUpperCase() + (/[a-z]/.test(text) ? rest : rest.toLowerCase());
  const sentence = /^.{12,}?(?<!\b(?:St|Ave|Rd|Dr|Blvd))\.(?= |$)/.exec(calm)?.[0] ?? calm;
  const plain = sentence.replace(/\.$/, "");
  if (plain.length <= LONGEST) return plain || null;
  return `${plain.slice(0, LONGEST).replace(/ \S*$/, "")}...`;
}

const shapeOf = (line: string | null | undefined): LonLat[] =>
  [...(line ?? "").matchAll(/\[(-?[\d.]+),\s*(-?[\d.]+)\]/g)].map(([, lon, lat]) => [
    Number(lon),
    Number(lat),
  ]);

function blocks({ type, currImpact, maxImpact }: CityClosure): boolean {
  const shut = type === "ROAD_CLOSED" || type === "HAZARD";
  return currImpact === "High" || (shut && maxImpact === "High");
}

/** What is in the way of traffic right now. Most of the list is small, or planned for later. */
export function readRoads(closures: CityClosure[], now: number): RoadClosure[] {
  return closures.flatMap((closure): RoadClosure[] => {
    const { id, road, expired, startTime, endTime } = closure;
    const end = endTime ? Number(endTime) : Number.POSITIVE_INFINITY;
    if (!id || !road || expired || !blocks(closure)) return [];
    if (Number(startTime ?? 0) > now || end <= now) return [];
    const { on, until } = workingUntil(closure, now);
    const shape = shapeOf(closure.geoPolyline);
    if (!on || !shape.length) return [];
    const endsAt = Math.min(end, until ?? end);
    return [
      {
        id,
        road: street(road),
        place: placeOf(closure),
        reason: reasonOf(closure.description),
        endsAt: Number.isFinite(endsAt) ? new Date(endsAt).toISOString() : null,
        shape,
      },
    ];
  });
}

/** The list doesn't say when it was made, so its newest change has to do. */
export const newestChange = (closures: CityClosure[]): number =>
  closures.reduce((newest, { lastUpdated }) => Math.max(newest, Number(lastUpdated ?? 0)), 0);
