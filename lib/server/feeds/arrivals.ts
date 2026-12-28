import { cancelledAt } from "@/lib/feeds/cancelled";
import { arrivalsAt } from "@/lib/feeds/predictions";
import { feedLookup } from "@/lib/server/timetable";
import type { Arrival, FeedStatus } from "@/lib/types";
import { getPredictions } from "./predictions";
import { getVehicles } from "./vehicles";

export interface Arrivals {
  feed: FeedStatus;
  arrivals: Arrival[];
  /** Due here in the next 24 hours, but not coming. */
  cancelled: Arrival[];
}

/** Soonest first. */
export async function getArrivals(stopId: string): Promise<Arrivals> {
  const [{ feed, predictions, cancelled }, { vehicles }, { due }] = await Promise.all([
    getPredictions(),
    getVehicles(),
    feedLookup(),
  ]);
  const now = Date.now();
  return {
    feed,
    arrivals: arrivalsAt(stopId, predictions, vehicles, now),
    cancelled: cancelledAt(stopId, cancelled, due, now),
  };
}
