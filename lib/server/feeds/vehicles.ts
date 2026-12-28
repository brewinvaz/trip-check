import { DOWN, VEHICLES_FRESH } from "@/lib/feeds/status";
import { readVehicles } from "@/lib/feeds/vehicles";
import { shared } from "@/lib/server/cache";
import { getRoutes } from "@/lib/server/timetable";
import type { VehiclesAnswer } from "@/lib/types";
import { realtime, report } from "./source";

/** Fetched only when someone asks, and one answer serves everyone for 10 seconds. */
export const getVehicles = (): Promise<VehiclesAnswer> =>
  shared("vehicles", 10_000, async () => {
    try {
      const [routes, { feed, entities }] = await Promise.all([
        getRoutes(),
        realtime("vehicles", VEHICLES_FRESH),
      ]);
      const byId = new Map(routes.map((route) => [route.id, route]));
      return { feed, vehicles: readVehicles(entities, byId, Date.now()) };
    } catch (error) {
      report("vehicles", error);
      return { feed: DOWN, vehicles: [] };
    }
  });
