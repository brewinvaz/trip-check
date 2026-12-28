import { arrivalsAt } from "@/lib/feeds/predictions";
import type { Arrival, FeedStatus } from "@/lib/types";
import { getPredictions } from "./predictions";
import { getVehicles } from "./vehicles";

/** Soonest first. */
export async function getArrivals(
  stopId: string,
): Promise<{ feed: FeedStatus; arrivals: Arrival[] }> {
  const [{ feed, predictions }, { vehicles }] = await Promise.all([
    getPredictions(),
    getVehicles(),
  ]);
  return { feed, arrivals: arrivalsAt(stopId, predictions, vehicles, Date.now()) };
}
