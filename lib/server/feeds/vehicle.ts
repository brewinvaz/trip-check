import { worst } from "@/lib/feeds/status";
import { getStop } from "@/lib/server/timetable";
import type { VehicleDetail } from "@/lib/types";
import { getPredictions } from "./predictions";
import { getVehicles } from "./vehicles";

const NEXT_STOPS = 12;

/** One vehicle and its next stops. It is null when it isn't on a trip or has stopped reporting. */
export async function getVehicle(id: string): Promise<VehicleDetail> {
  const [{ feed, vehicles }, predicted] = await Promise.all([getVehicles(), getPredictions()]);
  const vehicle = vehicles.find((one) => one.id === id) ?? null;
  if (!vehicle) return { feed, vehicle, towards: null, next: [] };
  const trip = predicted.predictions.find(({ tripId }) => tripId === vehicle.tripId);
  const now = Date.now();
  const ahead = (trip?.stops ?? []).filter(({ at }) => at >= now).slice(0, NEXT_STOPS);
  const next = await Promise.all(
    ahead.map(async ({ stopId, at }) => ({
      stopId,
      name: (await getStop(stopId))?.name ?? `Stop ${stopId}`,
      at: new Date(at).toISOString(),
    })),
  );
  return { feed: worst(feed, predicted.feed), vehicle, towards: trip?.towards ?? null, next };
}
