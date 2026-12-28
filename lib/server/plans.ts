import { planSubway, planSurface, type RidePlan } from "@/lib/commutes/plan";
import type { Ride, RouteAnswer } from "@/lib/types";
import { getLines, getRoute, getStations, rideOptions } from "./timetable";

/** What the timetable knows about a ride. Null when it can't be made, or no longer can. */
export async function planRide(ride: Ride): Promise<RidePlan | null> {
  if (ride.mode === "subway") {
    const [lines, stations] = await Promise.all([getLines(), getStations()]);
    return planSubway(
      ride,
      lines.find(({ id }) => id === ride.routeId),
      stations,
    );
  }
  const route = await getRoute(ride.routeId);
  return planSurface(ride, route) ?? (route && planOnBranch(ride, route));
}

/**
 * The branches of a route are joined into one list, where a stop near the end of a branch can come
 * too early. The builder offers what really leaves from a stop, so that settles it.
 */
async function planOnBranch(ride: Ride, route: RouteAnswer): Promise<RidePlan | null> {
  const options = await rideOptions({ kind: "stop", id: ride.fromId });
  const after = options
    .find((one) => one.routeId === ride.routeId && one.directionId === ride.directionId)
    ?.to.map(({ id }) => id);
  if (!after?.includes(ride.toId)) return null;
  const stopIds = [ride.fromId, ...after];
  const paths = route.paths.map((path) =>
    path.directionId === ride.directionId ? { ...path, stopIds } : path,
  );
  return planSurface(ride, { ...route, paths });
}
