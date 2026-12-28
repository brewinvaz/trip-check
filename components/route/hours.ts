import { addDays, atToronto, clock, toronto } from "@/lib/time";
import type { Direction, RouteHours } from "@/lib/types";

/** The parts of a day, each with a usual moment in it, as minutes after midnight. */
const PARTS = [
  { name: "Early morning", minutes: 6 * 60 },
  { name: "Morning", minutes: 8 * 60 + 30 },
  { name: "Midday", minutes: 12 * 60 + 30 },
  { name: "Afternoon", minutes: 17 * 60 },
  { name: "Evening", minutes: 20 * 60 + 30 },
  { name: "Night", minutes: 25 * 60 + 30 },
];

export interface DayPart {
  name: string;
  hours: RouteHours[];
}

/** Until 4 in the morning, people still mean the day before. */
export function dayParts(now: number): { name: string; at: Date }[] {
  const { date, hour } = toronto(now);
  const day = hour < 4 ? addDays(date, -1) : date;
  return PARTS.map(({ name, minutes }) => ({ name, at: atToronto(day, minutes) }));
}

/** "5 to 8 min", or "8 min" when both ends are the same. */
export function everyText(every: [number, number] | null | undefined): string | null {
  if (!every) return null;
  const [least, most] = every;
  return least === most ? `${least} min` : `${least} to ${most} min`;
}

export function hoursText(hours: RouteHours[] | null, direction: Direction) {
  const ours = hours?.find(({ directionId }) => directionId === direction);
  if (!ours) return null;
  return {
    first: ours.first ? clock(ours.first) : "None today",
    last: ours.last ? clock(ours.last) : "None today",
    every: everyText(ours.every) ?? "Not now",
  };
}

/** How often it runs in each part of the day. Parts without trips say so, and a day without any gives none. */
export function dayText(day: DayPart[], direction: Direction): { name: string; every: string }[] {
  const parts = day.map(({ name, hours }) => ({
    name,
    every: everyText(hours.find(({ directionId }) => directionId === direction)?.every),
  }));
  if (parts.every(({ every }) => every === null)) return [];
  return parts.map(({ name, every }) => ({
    name,
    every: every ? `every ${every}` : "Not running",
  }));
}
