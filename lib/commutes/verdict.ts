import type { Alert, FeedStatus, Verdict, VerdictLevel } from "@/lib/types";
import { type Hit, hitOf, isActive, touches, worstOf } from "./hits";
import type { RidePlan } from "./plan";
import { firstSentence, withRoutes } from "./reason";

/** A first departure further away than this makes the trip slower. */
const LONG_WAIT = 20;

export const HEADLINES: Record<VerdictLevel, string> = {
  ok: "Yes, your trip looks okay",
  slower: "Your trip may be slower than usual",
  disrupted: "No, your trip is disrupted",
  not_running: "Nothing is running right now",
  unknown: "We can't tell right now",
};

export interface RideState {
  plan: RidePlan;
  feed: FeedStatus;
  /** Minutes from now until the next departures, soonest first. */
  /** Not rounded, so that the same departure always adds up to the same time. */
  coming: number[];
  /** When the ones that were cancelled were due, soonest first. */
  cancelled?: string[];
}

export interface Decision extends Pick<Verdict, "level" | "headline" | "reasons" | "notes"> {
  /** What is wrong with each ride, in order. */
  trouble: (Hit | null)[];
}

/** The rules in docs/spec.md. The first one that fits decides, and its reasons come first. */
export function decide(
  rides: RideState[],
  allAlerts: Alert[],
  alertsFeed: FeedStatus,
  now: Date,
): Decision {
  const alerts = allAlerts.filter((alert) => isActive(alert, now));
  const plans = rides.map(({ plan }) => plan);
  const long = longWait(rides[0]);

  const lost = rides
    .filter(({ feed }) => feed.state !== "live")
    .map(({ plan }) => `${plan.label}: We can't get live times right now`);
  if (alertsFeed.state !== "live") {
    lost.unshift("The alerts aren't up to date, so there may be a disruption we can't see");
  }
  const empty = rides
    .filter(({ feed, coming }) => feed.state === "live" && coming.length === 0)
    .map(({ plan }) => `${plan.label}: Nothing is coming to ${plan.fromName} right now`);

  const inOrder: [VerdictLevel, string[]][] = [
    ["disrupted", alertReasons(alerts, plans, "disrupted")],
    ["unknown", lost],
    ["not_running", empty],
    ["slower", [...alertReasons(alerts, plans, "slower"), ...(long ? [long] : [])]],
  ];
  const level = inOrder.find(([, reasons]) => reasons.length > 0)?.[0] ?? "ok";
  return {
    level,
    headline: HEADLINES[level],
    reasons: unique(inOrder.flatMap(([, reasons]) => reasons)),
    notes: notesOn(alerts, plans),
    trouble: plans.map((plan, i) =>
      worstOf([...alerts.map((alert) => hitOf(alert, plan)), long && i === 0 ? "slower" : null]),
    ),
  };
}

/** Only the first wait counts: nobody is waiting for a later ride yet. */
function longWait(first: RideState | undefined): string | null {
  const wait = first?.feed.state === "live" ? first.coming.map(Math.floor)[0] : undefined;
  if (!first || wait === undefined || wait <= LONG_WAIT) return null;
  return `${first.plan.label}: The next one from ${first.plan.fromName} is ${wait} min away`;
}

/** The alerts whose worst effect on the trip is this one, each starting with the routes it hits. */
function alertReasons(alerts: Alert[], plans: RidePlan[], effect: Hit): string[] {
  return alerts.flatMap((alert) => {
    const hit = plans.filter((plan) => hitOf(alert, plan));
    if (worstOf(hit.map((plan) => hitOf(alert, plan))) !== effect) return [];
    return [withRoutes(alert.title, labelsOf(hit))];
  });
}

function notesOn(alerts: Alert[], plans: RidePlan[]): string[] {
  const notes = alerts
    .filter((alert) => !alert.disruption)
    .flatMap((alert) => {
      const about = plans.filter((plan) => touches(alert, plan));
      if (about.length === 0) return [];
      // An elevator's words start with its station, which says more than the line does.
      const title = firstSentence(alert.title);
      return [alert.kind === "access" ? title : withRoutes(title, labelsOf(about))];
    });
  return unique(notes);
}

export const labelsOf = (plans: RidePlan[]) => unique(plans.map(({ label }) => label));

const unique = (words: string[]) => [...new Set(words)];
