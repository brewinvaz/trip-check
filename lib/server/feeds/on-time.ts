import { countOnTime } from "@/lib/feeds/lateness";
import { worst } from "@/lib/feeds/status";
import type { OnTime } from "@/lib/types";
import { getPredictions } from "./predictions";
import { getVehicles } from "./vehicles";

/** Buses and streetcars across the network, when both feeds are live. */
export async function getOnTime(): Promise<OnTime> {
  const [{ feed, vehicles }, predictions] = await Promise.all([getVehicles(), getPredictions()]);
  const both = worst(feed, predictions.feed);
  const counted = both.state === "live" ? vehicles : [];
  return { feed: both, ...countOnTime(counted.map(({ lateness }) => lateness)) };
}
