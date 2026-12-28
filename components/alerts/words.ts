import { clock, dayAndMonth, dayName, toronto } from "@/lib/time";
import type { Alert, AlertKind } from "@/lib/types";
import type { Tone } from "../ui";

export const ALERT_KINDS: Record<AlertKind, { word: string; tone: Tone }> = {
  closure: { word: "No service", tone: "bad" },
  bypass: { word: "Not stopping", tone: "bad" },
  detour: { word: "Detour", tone: "slow" },
  delay: { word: "Delay", tone: "slow" },
  slow_zone: { word: "Slow zone", tone: "slow" },
  access: { word: "Out of service", tone: "slow" },
  other: { word: "Notice", tone: "mute" },
};

const DAY = 86_400_000;

/** "7:12 am" today, "Tuesday at 7:12 am" within a week, then "Dec 9", and "Dec 9, 2022" in another year. */
function moment(at: string, now: number): string {
  const { date } = toronto(at);
  const today = toronto(now).date;
  if (date === today) return clock(at);
  if (Math.abs(Date.parse(at) - now) < 6 * DAY) return `${dayName(at)} at ${clock(at)}`;
  const year = date.slice(0, 4);
  return year === today.slice(0, 4) ? dayAndMonth(at) : `${dayAndMonth(at)}, ${year}`;
}

/** "Since 7:12 am, until 10:00 pm". Null when neither end is known. */
export function whenOf(alert: Pick<Alert, "startsAt" | "endsAt">, now: number): string | null {
  const { startsAt, endsAt } = alert;
  const parts: string[] = [];
  if (startsAt)
    parts.push(`${Date.parse(startsAt) > now ? "Starts" : "Since"} ${moment(startsAt, now)}`);
  if (endsAt) parts.push(`until ${moment(endsAt, now)}`);
  const text = parts.join(", ");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

/**
 * "St Clair to Bloor-Yonge, eastbound". Leaves out what the title already says, and gives null when
 * nothing is left.
 */
export function whereOf(
  alert: Pick<Alert, "stationIds" | "direction" | "title">,
  names: Record<string, string>,
): string | null {
  const title = alert.title.toLowerCase();
  const said = (text: string) => title.includes(text.toLowerCase());
  const ends = [alert.stationIds[0], alert.stationIds.at(-1)]
    .map((id) => (id ? names[id] : undefined))
    .filter((name) => name !== undefined);
  const unique = [...new Set(ends)];
  const parts: string[] = [];
  if (!unique.every(said)) parts.push(unique.join(" to "));
  if (alert.direction && !said(alert.direction)) parts.push(`${alert.direction} only`);
  return parts.length ? parts.join(", ") : null;
}

/** What to say under the title, unless it only repeats it. */
export function moreOf({ title, description }: Pick<Alert, "title" | "description">) {
  const plain = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return plain(title).includes(plain(description)) ? null : description.trim();
}
