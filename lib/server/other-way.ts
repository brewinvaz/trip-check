import { hitOf, isActive } from "@/lib/commutes/hits";
import { inOrder, type Run, type Way } from "@/lib/commutes/other-way";
import type { RideState } from "@/lib/commutes/verdict";
import type { Prediction } from "@/lib/feeds/predictions";
import { MINUTE } from "@/lib/time";
import type { AlertsAnswer, OtherWay, Ride } from "@/lib/types";
import { shared } from "./cache";
import { getPredictions } from "./feeds/predictions";
import { planRide } from "./plans";
import { directWays, type FeedLookup, feedLookup, minutesOnFoot, pointOf } from "./timetable";

const KEPT = 30_000;

/** Another way around the one ride that is hit, or null when there is none. */
export async function otherWayFor(
  { plan: { ride } }: RideState,
  alerts: AlertsAnswer,
  ready: Date,
): Promise<OtherWay | null> {
  // Without the alerts, nobody can say that another route runs normally.
  if (alerts.feed.state !== "live") return null;
  const { routeId, directionId, fromId, toId } = ride;
  const wait = Math.round((ready.getTime() - Date.now()) / MINUTE);
  const key = `other way ${routeId} ${directionId} ${fromId} ${toId} ${wait}`;
  // The alerts are checked each time, because one can start while the search is kept.
  for (const { way, departs, arrives } of await shared(key, KEPT, () => find(ride, ready))) {
    if (!(await runsNormally(way, alerts))) continue;
    const { directionId: _, ...shown } = way;
    return { ...shown, departs: iso(departs), arrives: iso(arrives) };
  }
  return null;
}

/** Every way that goes there soon, the first to arrive first. */
async function find(ride: Ride, ready: Date): Promise<ReturnType<typeof inOrder>> {
  const kind = ride.mode === "subway" ? "station" : "stop";
  const from = pointOf({ kind, id: ride.fromId });
  const to = pointOf({ kind, id: ride.toId });
  if (!from || !to) return [];
  const [{ feed, predictions }, lookup] = await Promise.all([getPredictions(), feedLookup()]);
  if (feed.state !== "live") return [];

  const byRoute = Map.groupBy(predictions, ({ routeId }) => routeId);
  const ways = directWays(from, to, ride.routeId).map((way) => ({
    way,
    runs: (byRoute.get(way.routeId) ?? []).flatMap((trip) => runOf(trip, way, lookup) ?? []),
  }));
  return inOrder(ways, ready.getTime(), minutesOnFoot(from, to));
}

const iso = (at: number) => new Date(at).toISOString();

/** Null when this trip doesn't go from the one stop to the other, as on another branch. */
function runOf({ tripId, stops }: Prediction, { from, to }: Way, { due }: FeedLookup): Run | null {
  const start = stops.findIndex(({ stopId }) => stopId === from.id);
  const departs = stops[start]?.at;
  if (departs === undefined) return null;
  const live = stops.slice(start + 1).find(({ stopId }) => stopId === to.id)?.at;
  if (live !== undefined) return { departs, arrives: live };
  // The live times leave out the last stop, and some end early. The timetable knows the rest.
  const near = new Date(departs);
  const [leaves, reaches] = [due(tripId, from.id, near), due(tripId, to.id, near)];
  const minutes = leaves && reaches ? reaches.getTime() - leaves.getTime() : 0;
  return minutes > 0 ? { departs, arrives: departs + minutes } : null;
}

/** False when any disruption hits the part of the route that you'd ride. */
async function runsNormally(way: Way, { active }: AlertsAnswer): Promise<boolean> {
  const { routeId, mode, directionId, from, to } = way;
  const ride = { kind: "ride" as const, routeId, mode, directionId, fromId: from.id, toId: to.id };
  const plan = await planRide(ride);
  const now = new Date();
  return plan !== null && !active.some((alert) => isActive(alert, now) && hitOf(alert, plan));
}
