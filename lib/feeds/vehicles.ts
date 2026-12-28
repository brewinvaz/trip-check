import type { Route, Vehicle } from "@/lib/types";
import type { Entity } from "./gtfs";

/** The feed can be fresh while one vehicle in it has been quiet for a long time. */
const QUIET = 5 * 60_000;

/** Vehicles on a trip of a route in the timetable. The others are going to or from the garage. */
export function readVehicles(
  entities: Entity[],
  routes: ReadonlyMap<string, Pick<Route, "mode">>,
  now: number,
): Vehicle[] {
  return entities.flatMap(({ id, vehicle }): Vehicle[] => {
    const { tripId, routeId = "" } = vehicle?.trip ?? {};
    const mode = routes.get(routeId)?.mode;
    if (!vehicle?.position || !tripId || !mode || mode === "subway") return [];
    const { latitude, longitude, bearing } = vehicle.position;
    const at = (vehicle.timestamp ?? 0) * 1000;
    // Without a GPS fix, a vehicle says it is at 0, 0.
    if (now - at > QUIET || !latitude || !longitude) return [];
    return [
      {
        id: vehicle.vehicle?.id ?? id,
        routeId,
        mode,
        lat: Number(latitude.toFixed(5)),
        lon: Number(longitude.toFixed(5)),
        bearing: bearing ?? null,
        tripId,
        directionId: null,
        crowding: null,
        lateness: null,
        reportedAt: new Date(at).toISOString(),
      },
    ];
  });
}
