import type { Alert, Commute } from "@/lib/types";
import type { Disruption } from "./check";
import type { Message } from "./push";

export const GOOD_CHECKS = 3;

export interface Hit {
  userId: string;
  commute: Commute;
  alert: Disruption;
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

/** A locked phone shows about three lines. */
const LONGEST = 150;
const brief = (text: string) =>
  text.length <= LONGEST ? text : `${text.slice(0, LONGEST).replace(/[\s,.]+\S*$/, "")}…`;

export const disruptionMessage = ({ commute, alert }: Hit): Message => ({
  title: `${commute.name}: ${alert.effect === "disrupted" ? "disrupted" : "may be slower"}`,
  body: brief(alert.reason),
  path: `/commutes/${commute.id}`,
  tag: alert.id,
});

/** It takes the place of the message about the disruption. */
export const clearMessage = (told: Told, commuteName: string): Message => ({
  title: `${commuteName}: all clear`,
  body: `This is over. ${told.title}`,
  path: `/commutes/${told.commuteId}`,
  tag: told.alertId,
});
