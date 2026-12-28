import { planSubway, planSurface, type RidePlan } from "@/lib/commutes/plan";
import type { Ride } from "@/lib/types";
import { getLines, getRoute, getStations } from "./timetable";

/** What the timetable knows about a ride. Null when it can't be made, or no longer can. */
export async function planRide(ride: Ride): Promise<RidePlan | null> {
  if (ride.mode !== "subway") return planSurface(ride, await getRoute(ride.routeId));
  const [lines, stations] = await Promise.all([getLines(), getStations()]);
  return planSubway(
    ride,
    lines.find(({ id }) => id === ride.routeId),
    stations,
  );
}
