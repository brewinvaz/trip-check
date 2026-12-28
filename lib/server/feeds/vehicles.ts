import { DOWN, VEHICLES_FRESH } from "@/lib/feeds/status";
import { readVehicles } from "@/lib/feeds/vehicles";
import { shared } from "@/lib/server/cache";
import { feedLookup, getRoutes } from "@/lib/server/timetable";
import type { VehiclesAnswer } from "@/lib/types";
import { getLateness } from "./lateness";
import { realtime, report } from "./source";

/** Fetched only when someone asks, and one answer serves everyone for 10 seconds. */
export const getVehicles = (): Promise<VehiclesAnswer> =>
  shared("vehicles", 10_000, async () => {
    try {
      const [{ feed, entities }, routes, { trip }, lateness] = await Promise.all([
        realtime("vehicles", VEHICLES_FRESH),
        getRoutes(),
        feedLookup(),
        getLateness(),
      ]);
      const data = { routes: new Map(routes.map((route) => [route.id, route])), trip, lateness };
      return { feed, vehicles: readVehicles(entities, data, Date.now()) };
    } catch (error) {
      report("vehicles", error);
      return { feed: DOWN, vehicles: [] };
    }
  });
