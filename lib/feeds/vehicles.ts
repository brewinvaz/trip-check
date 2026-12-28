import type { Crowding, Direction, Route, Vehicle } from "@/lib/types";
import type { Entity } from "./gtfs";

/** The feed can be fresh while one vehicle in it has been quiet for a long time. */
const QUIET = 5 * 60_000;

/** The feed counts from empty (0) through few seats (2) and standing room (3) to turning people away (6). */
export function crowdingOf(status: number | undefined): Crowding | null {
  if (status === undefined || status > 6) return null;
  if (status <= 1) return "seats";
  return status <= 3 ? "few" : "full";
}

/** In km/h. No bus goes faster, not even on a highway: the GPS jumped. */
const FASTEST = 110;

function speedOf(metresASecond: number | undefined): number | null {
  const speed = Math.round((metresASecond ?? Number.NaN) * 3.6);
  return speed <= FASTEST ? speed : null;
}

export interface VehicleData {
  routes: ReadonlyMap<string, Pick<Route, "mode">>;
  trip: (tripId: string) => { directionId: Direction | null } | null | undefined;
  /** Seconds behind the timetable, by trip. */
  lateness: ReadonlyMap<string, number>;
}

/** Vehicles on a trip of a route in the timetable. The others are going to or from the garage. */
export function readVehicles(entities: Entity[], data: VehicleData, now: number): Vehicle[] {
  return entities.flatMap(({ id, vehicle }): Vehicle[] => {
    const { tripId, routeId = "" } = vehicle?.trip ?? {};
    const mode = data.routes.get(routeId)?.mode;
    if (!vehicle?.position || !tripId || !mode || mode === "subway") return [];
    const { latitude, longitude, bearing, speed } = vehicle.position;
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
        directionId: data.trip(tripId)?.directionId ?? null,
        crowding: crowdingOf(vehicle.occupancyStatus),
        lateness: data.lateness.get(tripId) ?? null,
        speed: speedOf(speed),
        reportedAt: new Date(at).toISOString(),
      },
    ];
  });
}
