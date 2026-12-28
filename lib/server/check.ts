import { arrivalText, followTrip, leavingFor, type TimedRide } from "@/lib/commutes/arrival";
import { cancelledNotes } from "@/lib/commutes/cancelled";
import { type Hit, hitOf, isActive, worstOf } from "@/lib/commutes/hits";
import { withRoutes } from "@/lib/commutes/reason";
import { decide, labelsOf, type RideState } from "@/lib/commutes/verdict";
import { windowOf } from "@/lib/commutes/window";
import { MINUTE } from "@/lib/time";
import type { Alert, Commute, Ride, RideReport, Verdict } from "@/lib/types";
import { getAlerts } from "./feeds";
import { liveRide } from "./live-rides";
import { outOfDate } from "./out-of-date";
import { planRide } from "./plans";
import { nextScheduled, rideMinutes, usualGap } from "./timetable";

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
  return {
    ...decision,
    ...when,
    notes: [...times.cancelled, ...decision.notes],
    rides: times.rides,
    arrival: level === "ok" || level === "slower" ? times.arrival : null,
    nextScheduled: level === "not_running" ? await nextDue(known, now) : null,
  };
}

/** What each ride's row shows, and when the whole trip would end. */
async function timesOf(
  commute: Commute,
  states: RideState[],
  trouble: (Hit | null)[],
  now: Date,
): Promise<Pick<Verdict, "rides" | "arrival"> & { cancelled: string[] }> {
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
      next: i === 0 ? coming : (times?.next ?? []),
      every: i === 0 ? null : (times?.every ?? null),
      trouble: trouble[i] ?? null,
    };
  });
  return {
    rides: await Promise.all(rides),
    cancelled: cancelledNotes(states, followed.rides, now),
    arrival: arriveAt && {
      leaveAt: leaving.leaveAt.toISOString(),
      arriveAt: arriveAt.toISOString(),
      text: arrivalText(leaving, arriveAt),
    },
  };
}

/** Some routes rest at weekends, so tomorrow isn't always far enough. */
const DAYS_AHEAD = 6;
const DAY = 24 * 60 * MINUTE;

/** When the first ride with nothing coming is next due. */
async function nextDue(states: RideState[], now: Date): Promise<Verdict["nextScheduled"]> {
  const state = states.find(({ coming }) => coming.length === 0);
  if (!state) return null;
  const { fromId, routeId, directionId } = state.plan.ride;
  // The timetable still has the ones that were cancelled.
  const cancelled = new Set(state.cancelled?.map((at) => Date.parse(at)));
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
