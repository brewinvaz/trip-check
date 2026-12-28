import { withRoutes } from "@/lib/commutes/reason";
import { addDays, atToronto, MINUTE, minutesOf, toronto, weekdayOf } from "@/lib/time";
import type { Alert, AlertKind, Commute } from "@/lib/types";
import type { Message } from "./push";

const LEAD = 60;
export const GOOD_CHECKS = 3;

/** From an hour before it starts until it ends, on its days. A day is the one the commute starts on. */
export function isWatched(commute: Pick<Commute, "days" | "start" | "end">, now: Date): boolean {
  const start = minutesOf(commute.start);
  const end = minutesOf(commute.end) + (minutesOf(commute.end) <= start ? 1440 : 0);
  // Yesterday's can still be on after midnight, and tomorrow's can start before it.
  return [-1, 0, 1].some((days) => {
    const date = addDays(toronto(now).date, days);
    return (
      commute.days.includes(weekdayOf(date)) &&
      +now >= +atToronto(date, start) - LEAD * MINUTE &&
      +now < +atToronto(date, end)
    );
  });
}

export interface Hit {
  userId: string;
  commute: Commute;
  alert: Alert;
}

/** An alert someone was told about. It has a key for each name it went by. */
export interface Told {
  userId: string;
  alertId: string;
  commuteId: string;
  title: string;
  keys: string[];
  missed: number;
}

/** The hits to tell people about: each alert once for each person, whatever name it goes by now. */
export function newHits(hits: Hit[], told: Pick<Told, "userId" | "keys">[]): Hit[] {
  const known = new Set(told.flatMap(({ userId, keys }) => keys.map((key) => `${userId} ${key}`)));
  return hits.filter(({ userId, alert }) => {
    const names = [alert.id, ...alert.keys].map((key) => `${userId} ${key}`);
    const seen = names.some((name) => known.has(name));
    for (const name of names) known.add(name);
    return !seen;
  });
}

export interface Ending {
  told: Told;
  /** "wait" for more checks, "tell" them it is over, or "close" it when the trip is over too. */
  next: "wait" | "tell" | "close";
  missed: number;
}

/** What to do about each alert people were told about, after a good check. */
export function endings(
  told: Told[],
  alerts: Alert[],
  isOn: (commuteId: string) => boolean,
): Ending[] {
  const present = new Set(alerts.flatMap(({ id, keys }) => [id, ...keys]));
  return told.map((one) => {
    if (one.keys.some((key) => present.has(key))) return { told: one, next: "wait", missed: 0 };
    const missed = one.missed + 1;
    if (missed < GOOD_CHECKS) return { told: one, next: "wait", missed };
    return { told: one, next: isOn(one.commuteId) ? "tell" : "close", missed };
  });
}

const WORDS: Partial<Record<AlertKind, string>> = {
  closure: "no service",
  bypass: "trains pass a station",
  detour: "detour",
  delay: "delay",
};

export function disruptionMessage({ commute, alert }: Hit): Message {
  const rides = commute.steps.filter((step) => step.kind === "ride");
  const hit = rides.filter(({ routeId }) => alert.routeIds.includes(routeId));
  const labels = hit.map(({ mode, routeId }) => (mode === "subway" ? `Line ${routeId}` : routeId));
  return {
    title: `${commute.name}: ${WORDS[alert.kind] ?? "disrupted"}`,
    body: withRoutes(alert.title, [...new Set(labels)]),
    path: `/commutes/${commute.id}`,
    tag: alert.id,
  };
}

/** It takes the place of the message about the disruption. */
export const clearMessage = (told: Told, commuteName: string): Message => ({
  title: `${commuteName}: all clear`,
  body: `This is over. ${told.title}`,
  path: `/commutes/${told.commuteId}`,
  tag: told.alertId,
});
