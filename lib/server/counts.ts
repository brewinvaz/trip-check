import type { AlertCount, VehicleCounts } from "@/lib/types";
import { getAlerts, getVehicles } from "./feeds";

/** Home only needs two numbers, not fifteen hundred vehicles. */
export async function getCounts(): Promise<VehicleCounts> {
  const { feed, vehicles } = await getVehicles();
  const buses = vehicles.filter(({ mode }) => mode === "bus").length;
  return { feed, buses, streetcars: vehicles.length - buses };
}

/** The toolbar only needs the disruptions. Slow zones and elevators are always there, so they'd say nothing. */
export async function getAlertCount(): Promise<AlertCount> {
  const { feed, active } = await getAlerts();
  const live = feed.state === "live";
  return { feed, disruptions: live ? active.filter(({ disruption }) => disruption).length : 0 };
}
