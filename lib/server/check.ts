import { arrivalText, followTrip, leavingFor, type TimedRide } from "@/lib/commutes/arrival";
import { cancelledNotes } from "@/lib/commutes/cancelled";
import { type Hit, hitOf, isActive, worstOf } from "@/lib/commutes/hits";
import { leaveBy, leaveByText } from "@/lib/commutes/leave-by";
import { withRoutes } from "@/lib/commutes/reason";
import { decide, labelsOf, type RideState } from "@/lib/commutes/verdict";
import { windowOf } from "@/lib/commutes/window";
import { exactMinutesUntil, MINUTE } from "@/lib/time";
import type { Alert, AlertsAnswer, Commute, Ride, RideReport, Verdict } from "@/lib/types";
import { getAlerts } from "./feeds";
import { liveRide } from "./live-rides";
import { otherWayFor } from "./other-way";
import { outOfDate } from "./out-of-date";
import { planRide } from "./plans";
import { departuresFor, nextScheduled, rideMinutes, usualGap } from "./timetable";

const ridesOf = ({ steps }: Commute): Ride[] => steps.filter((step) => step.kind === "ride");

/** The answer for one commute right now. */
export async function checkCommute(commute: Commute, now = new Date()): Promise<Verdict> {
  const rides = ridesOf(commute);
  const [alerts, states] = await Promise.all([
    getAlerts(),
    Promise.all(rides.map((ride) => liveRide(ride, now))),
  ]);
  const { start, active } = windowOf(commute, now);
  const when = { startsAt: start.toISOString(), active, checkedAt: now.toISOString() };
  const known = states.filter((state) => state !== null);
  if (known.length < rides.length) return { ...(await outOfDate(rides, states)), ...when };

  const { trouble, ...decision } = decide(known, alerts.active, alerts.feed, now);
  const times = await timesOf(commute, known, trouble, now);
  const { level } = decision;
  const goes = level === "ok" || level === "slower";
  return {
    ...decision,
    ...when,
    notes: [...times.cancelled, ...decision.notes],
    rides: times.rides,
    arrival: goes ? times.arrival : null,
    leaveBy: goes ? times.leaveBy : null,
    nextScheduled: level === "not_running" ? await nextDue(known, now) : null,
    otherWay:
      level === "disrupted" || level === "not_running"
        ? await around(known, trouble, times.there, alerts, now)
        : null,
  };
}

/** Another way around the ride that is hit. When two are, one other bus or streetcar isn't enough. */
async function around(
  states: RideState[],
  trouble: (Hit | null)[],
  there: (number | null)[],
  alerts: AlertsAnswer,
  now: Date,
): Promise<Verdict["otherWay"]> {
  const hit = states.flatMap(({ coming }, i) =>
    trouble[i] === "disrupted" || coming.length === 0 ? [i] : [],
  );
  const [i = -1] = hit;
  const [state, minutes] = [states[i], there[i] ?? null];
  if (hit.length !== 1 || !state || minutes === null) return null;
  return otherWayFor(state, alerts, new Date(now.getTime() + minutes * MINUTE));
}

interface Times extends Pick<Verdict, "rides" | "arrival" | "leaveBy"> {
  cancelled: string[];
  /** Minutes until they'd be where each ride starts. Null when nobody can say. */
  there: (number | null)[];
}

/** What each ride's row shows, and when the whole trip would end. */
async function timesOf(
  commute: Commute,
  states: RideState[],
  trouble: (Hit | null)[],
  now: Date,
): Promise<Times> {
  const timed = states.map(
    ({ plan: { ride }, feed, coming }, i): TimedRide => ({
      kind: "ride",
      coming,
      open: feed.state === "live" && coming.length > 0 && trouble[i] !== "disrupted",
      onBoard: (at) => rideMinutes(ride, at),
      usualGap: (at) => usualGap(ride.routeId, ride.directionId, ride.fromId, at),
    }),
  );
  const inTurn = timed.values();
  const steps = commute.steps.flatMap((step) =>
    step.kind === "walk" ? step : (inTurn.next().value ?? []),
  );
  const leaving = leavingFor(commute, now);
  const followed = await followTrip(steps, leaving.leaveAt, now);
  const { arriveAt } = followed;

  const rides = states.map(async ({ plan, coming }, i): Promise<RideReport> => {
    const times = followed.rides[i];
    const minutes = times?.minutes ?? (await rideMinutes(plan.ride, now));
    return {
      step: plan.ride,
      fromName: plan.fromName,
      toName: plan.toName,
      towards: plan.towards,
      minutes: minutes === null ? null : Math.round(minutes),
      next: i === 0 ? coming.map(Math.floor) : (times?.next ?? []),
      every: i === 0 ? null : (times?.every ?? null),
      trouble: trouble[i] ?? null,
    };
  });
  const { arriveBy } = leaving;
  const latest =
    arriveBy && (await leaveBy(steps, await dueUntil(states, now, arriveBy), arriveBy, now));
  return {
    there: followed.rides.map((times) => times?.there ?? null),
    rides: await Promise.all(rides),
    leaveBy: latest && {
      at: latest.at.toISOString(),
      about: latest.about,
      late: latest.late,
      text: leaveByText(latest, arriveBy),
    },
    cancelled: cancelledNotes(states, followed.rides, now),
    arrival: arriveAt && {
      leaveAt: leaving.leaveAt.toISOString(),
      arriveAt: arriveAt.toISOString(),
      text: arrivalText(leaving, arriveAt),
    },
  };
}

/** Minutes from now until the first ride's departures in the timetable, without the cancelled ones. */
async function dueUntil([first]: RideState[], now: Date, until: Date): Promise<number[]> {
  if (!first) return [];
  const off = offTimes(first);
  return (await departuresFor(first.plan.ride, now, until))
    .filter((at) => !off.has(Date.parse(at)))
    .map((at) => exactMinutesUntil(at, now.getTime()));
}

/** The timetable still has the ones that were cancelled. */
const offTimes = ({ cancelled }: RideState) => new Set(cancelled?.map((at) => Date.parse(at)));

/** Some routes rest at weekends, so tomorrow isn't always far enough. */
const DAYS_AHEAD = 6;
const DAY = 24 * 60 * MINUTE;

/** When the first ride with nothing coming is next due. */
async function nextDue(states: RideState[], now: Date): Promise<Verdict["nextScheduled"]> {
  const state = states.find(({ coming }) => coming.length === 0);
  if (!state) return null;
  const { fromId, routeId, directionId } = state.plan.ride;
  const cancelled = offTimes(state);
  for (let day = 0; day < DAYS_AHEAD; day++) {
    const after = new Date(now.getTime() + day * DAY);
    const due = await nextScheduled(fromId, routeId, directionId, after, 1 + cancelled.size);
    const at = due.find((one) => !cancelled.has(Date.parse(one)));
    if (at) return { routeId, at };
  }
  return null;
}

export interface Disruption extends Alert {
  effect: Hit;
  /** Its words, starting with the routes it hits: "504: Detour via Queen St". */
  reason: string;
}

/** The active disruptions that hit a ride of this commute. */
export async function disruptionsFor(
  commute: Commute,
  alerts: Alert[],
  now = new Date(),
): Promise<Disruption[]> {
  const plans = (await Promise.all(ridesOf(commute).map(planRide))).filter((plan) => plan !== null);
  return alerts
    .filter((alert) => isActive(alert, now))
    .flatMap((alert) => {
      const hit = plans.filter((plan) => hitOf(alert, plan));
      const effect = worstOf(hit.map((plan) => hitOf(alert, plan)));
      return effect ? { ...alert, effect, reason: withRoutes(alert.title, labelsOf(hit)) } : [];
    });
}
