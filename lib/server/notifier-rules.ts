import { windowOf } from "@/lib/commutes/window";
import { MINUTE, shortClock, toronto } from "@/lib/time";
import type { Alert, Commute, RideReport, Verdict } from "@/lib/types";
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
  /** It ended. If it comes back, it is news again. */
  over: boolean;
}

/** The hits to tell people about: each alert once for each person while it lasts, whatever its name is now. */
export function newHits(hits: Hit[], told: Pick<Told, "userId" | "keys" | "over">[]): Hit[] {
  const lasting = told.filter(({ over }) => !over);
  const known = new Set(
    lasting.flatMap(({ userId, keys }) => keys.map((key) => `${userId} ${key}`)),
  );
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

/** Long enough to put a coat on. */
export const REMIND_MINUTES = 10;
/** A long trip can need someone to leave before the time they usually do. */
const LOOK_AHEAD = 120;

/** The day of the trip that is on or next, as each is reminded of once. */
export const tripDay = (commute: Commute, now: Date) => toronto(windowOf(commute, now).start).date;

/** Whether today's trip still needs its reminder. `days` are the ones that had theirs. */
export function wantsReminder(commute: Commute, days: string[], now: Date): boolean {
  const away = (windowOf(commute, now).start.getTime() - now.getTime()) / MINUTE;
  return commute.remind && away <= LOOK_AHEAD && !days.includes(tripDay(commute, now));
}

type Timed = Pick<Verdict, "level" | "leaveBy" | "startsAt" | "rides">;

/** When the trip can't be timed, it is the time they said they leave at. */
const leaveAt = ({ leaveBy, startsAt }: Timed) => Date.parse(leaveBy?.at ?? startsAt);

/** It promises a trip, so it says nothing while there is none to promise. */
const isPromised = ({ level }: Timed) => level === "ok" || level === "slower";

const minutesLeft = (verdict: Timed, now: Date) => (leaveAt(verdict) - now.getTime()) / MINUTE;

/** True while there is still time before they have to leave. */
export const hasTime = (verdict: Timed, now: Date) =>
  isPromised(verdict) && !verdict.leaveBy?.late && minutesLeft(verdict, now) >= 0;

/**
 * From 10 minutes before it is time to leave. A delay can use up what was left, so being late counts
 * too, but only when they had time at the last checks: nobody halfway there needs to hear "leave now".
 */
export function isTimeToGo(verdict: Timed, now: Date, hadTime: boolean): boolean {
  if (!isPromised(verdict)) return false;
  if (verdict.leaveBy?.late) return hadTime;
  const left = minutesLeft(verdict, now);
  // Times are whole minutes, so the last one is up to a minute old.
  return left <= REMIND_MINUTES && left > -1;
}

const slowerWords = (rides: Pick<RideReport, "step" | "trouble">[]) => {
  const slow = rides.filter(({ trouble }) => trouble);
  const names = slow.map(({ step }) =>
    step.mode === "subway" ? `Line ${step.routeId}` : `the ${step.routeId}`,
  );
  const last = names.pop();
  if (!last) return "Slower than usual.";
  return `Slower than usual on ${names.length ? `${names.join(", ")} and ` : ""}${last}.`;
};

/** "Work: leave by 7:42", and how the trip looks. */
export function reminderMessage(commute: Commute, verdict: Timed, now: Date): Message {
  const { leaveBy, level, rides } = verdict;
  const by = leaveBy ? `by ${leaveBy.about ? "about " : ""}` : "at ";
  const slower = level === "slower" ? slowerWords(rides) : "";
  const late = `You may arrive late. ${slower}`.trim();
  return {
    title: `${commute.name}: leave ${leaveBy?.late ? "now" : by + shortClock(leaveAt(verdict))}`,
    body: leaveBy?.late ? late : slower || "Your trip looks okay.",
    path: `/commutes/${commute.id}`,
    tag: `leave-${commute.id}`,
    minutes: Math.max(5, Math.round(minutesLeft(verdict, now))),
  };
}
