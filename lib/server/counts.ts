import type { VehicleCounts } from "@/lib/types";
import { getVehicles } from "./feeds";

/** Home only needs two numbers, not fifteen hundred vehicles. */
export async function getCounts(): Promise<VehicleCounts> {
  const { feed, vehicles } = await getVehicles();
  const buses = vehicles.filter(({ mode }) => mode === "bus").length;
  return { feed, buses, streetcars: vehicles.length - buses };
}
