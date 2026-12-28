import { DOWN, VEHICLES_FRESH } from "@/lib/feeds/status";
import { readVehicles } from "@/lib/feeds/vehicles";
import { shared } from "@/lib/server/cache";
import { feedLookup, getRoutes } from "@/lib/server/timetable";
import type { VehiclesAnswer } from "@/lib/types";
import { getLateness } from "./lateness";
import { getPredictions } from "./predictions";
import { realtime, report } from "./source";

/** Fetched only when someone asks, and one answer serves everyone for 10 seconds. */
export const getVehicles = (): Promise<VehiclesAnswer> =>
  shared("vehicles", 10_000, async () => {
    try {
      const [{ feed, entities }, routes, lookup, lateness, { predictions }] = await Promise.all([
        realtime("vehicles", VEHICLES_FRESH),
        getRoutes(),
        feedLookup(),
        getLateness(),
        getPredictions(),
      ]);
      // Predictions know the stops to come, so they can place a trip that the timetable doesn't have.
      const predicted = new Map(predictions.map((prediction) => [prediction.tripId, prediction]));
      const data = {
        routes: new Map(routes.map((route) => [route.id, route])),
        trip: (tripId: string) => lookup.trip(tripId) ?? predicted.get(tripId),
        lateness,
      };
      return { feed, vehicles: readVehicles(entities, data, Date.now()) };
    } catch (error) {
      report("vehicles", error);
      return { feed: DOWN, vehicles: [] };
    }
  });
