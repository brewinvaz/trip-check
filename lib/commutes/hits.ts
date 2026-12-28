import type { Alert } from "@/lib/types";
import type { RidePlan } from "./plan";

export type Hit = "disrupted" | "slower";

/** An alert with no start or no end is open on that side. */
export function isActive({ startsAt, endsAt }: Pick<Alert, "startsAt" | "endsAt">, now: Date) {
  if (startsAt && Date.parse(startsAt) > now.getTime()) return false;
  return !endsAt || Date.parse(endsAt) > now.getTime();
}

const ways = (text: string): string[] => text.toLowerCase().match(/north|south|east|west/g) ?? [];

/** False only when the alert and the ride both say which way, and they differ. */
function sameWay(alertSays: string | null, heading: string): boolean {
  const alertWays = ways(alertSays ?? "");
  const rideWays = ways(heading);
  if (alertWays.length === 0 || rideWays.length === 0) return true;
  return rideWays.some((way) => alertWays.includes(way));
}

/** Whether an alert is about this ride, whatever kind of alert it is. */
export function touches(alert: Alert, { ride, placeIds, headings }: RidePlan): boolean {
  if (!alert.routeIds.includes(ride.routeId)) return false;
  const last = placeIds.length - 1;
  // Nobody rides on from the last stop, so it takes the heading it was reached with.
  const goes = (i: number) => sameWay(alert.direction, headings[Math.min(i, last - 1)] ?? "");
  const named = ride.mode === "subway" ? alert.stationIds : alert.stopIds;
  const isNamed = (i: number) => i <= last && named.includes(placeIds[i] ?? "");

  if (named.length === 0) return placeIds.some((_, i) => goes(i));
  // An elevator serves both ways. Riding past it, or past a station trains skip, changes nothing.
  if (alert.kind === "access") return isNamed(0) || isNamed(last);
  if (alert.kind === "bypass") return [0, last].some((i) => isNamed(i) && goes(i));
  // A stretch of track counts when the ride uses part of it, not when they only meet at a station.
  if (ride.mode === "subway" && named.length > 1) {
    // Both sides of Union are "northbound" away from it, so there the order of the stations decides.
    const aroundUnion = alert.direction !== null && named.slice(1, -1).includes("union");
    const order = (i: number) => named.indexOf(placeIds[i] ?? "");
    const along = (i: number) => (aroundUnion ? order(i) < order(i + 1) : goes(i));
    return placeIds.some((_, i) => isNamed(i) && isNamed(i + 1) && along(i));
  }
  return placeIds.some((_, i) => isNamed(i) && goes(i));
}

/** How an alert changes a ride, or null when it doesn't. The verdict and notifications share it. */
export function hitOf(alert: Alert, plan: RidePlan): Hit | null {
  if (!alert.disruption || !touches(alert, plan)) return null;
  if (alert.kind === "closure" || alert.kind === "bypass") return "disrupted";
  const { mode, fromId, toId } = plan.ride;
  const missesAnEnd = alert.stopIds.includes(fromId) || alert.stopIds.includes(toId);
  return alert.kind === "detour" && mode !== "subway" && missesAnEnd ? "disrupted" : "slower";
}

/** The worst of several hits. */
export function worstOf(hits: (Hit | null)[]): Hit | null {
  if (hits.includes("disrupted")) return "disrupted";
  return hits.includes("slower") ? "slower" : null;
}
