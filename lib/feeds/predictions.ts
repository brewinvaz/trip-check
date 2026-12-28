import type { Arrival, Direction, Route, Vehicle } from "@/lib/types";
import type { Entity } from "./gtfs";

export interface KnownTrip {
  routeId: string;
  directionId: Direction;
  towards: string;
  lastStopId: string;
}

/** What the timetable knows about the ids in the live feeds. */
export interface FeedLookup {
  /** The number on the pole for a stop in the feed. */
  stop: (feedStopId: string) => string | null;
  trip: (tripId: string) => KnownTrip | null;
  /** For a trip that it doesn't have, from the stops still to come. `first` is the number of the first. */
  guess: (routeId: string, stopIds: string[], first?: number) => KnownTrip | null;
  /** When the trip is due at a stop, on the service day closest to `near`. */
  due: (tripId: string, stopId: string, near: Date) => Date | null;
}

export interface Prediction {
  tripId: string;
  routeId: string;
  mode: "bus" | "streetcar";
  directionId: Direction | null;
  towards: string;
  vehicleId: string | null;
  /** In order, with `at` in milliseconds. The last stop is left out, because nobody can get on there. */
  stops: { stopId: string; at: number }[];
}

// What the feed's numbers mean.
const CANCELED = 3;
const DELETED = 7;
const SKIPPED = 1;
const NO_DATA = 2;

export function readPredictions(
  entities: Entity[],
  routes: ReadonlyMap<string, Pick<Route, "mode" | "name">>,
  lookup: Pick<FeedLookup, "stop" | "trip" | "guess">,
): Prediction[] {
  return entities.flatMap(({ tripUpdate }): Prediction[] => {
    const { tripId, routeId = "", scheduleRelationship: status } = tripUpdate?.trip ?? {};
    const route = routes.get(routeId);
    if (!tripUpdate || !tripId || !route || route.mode === "subway") return [];
    if (status === CANCELED || status === DELETED) return [];
    const stops = (tripUpdate.stopTimeUpdate ?? []).flatMap((call) => {
      const stopId = lookup.stop(call.stopId ?? "");
      const seconds = call.arrival?.time || call.departure?.time;
      const passes = call.scheduleRelationship === SKIPPED || call.scheduleRelationship === NO_DATA;
      return !stopId || !seconds || passes
        ? []
        : [{ stopId, at: seconds * 1000, number: call.stopSequence }];
    });
    // The TTC changes every trip id with a new timetable, and ours can be a few days behind.
    const trip =
      lookup.trip(tripId) ??
      lookup.guess(
        routeId,
        stops.map(({ stopId }) => stopId),
        stops[0]?.number,
      );
    if (trip && stops.at(-1)?.stopId === trip.lastStopId) stops.pop();
    return [
      {
        tripId,
        routeId,
        mode: route.mode,
        directionId: trip?.directionId ?? null,
        towards: trip?.towards ?? route.name,
        vehicleId: tripUpdate.vehicle?.id ?? null,
        stops: stops.map(({ stopId, at }) => ({ stopId, at })),
      },
    ];
  });
}

/** A vehicle that was due a moment ago is probably still at the stop. */
const JUST_GONE = 30_000;
const AHEAD = 90 * 60_000;

/** What is coming to one stop, soonest first. */
export function arrivalsAt(
  stopId: string,
  predictions: Prediction[],
  vehicles: Vehicle[],
  now: number,
): Arrival[] {
  const byId = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  return predictions
    .flatMap(({ stops, tripId, routeId, mode, towards, directionId, vehicleId }) => {
      const vehicle = byId.get(vehicleId ?? "");
      // Many vehicles are still on the trip before this one, and that isn't how full they will be.
      const here = vehicle?.tripId === tripId ? vehicle : null;
      return stops
        .filter((stop) => stop.stopId === stopId)
        .filter(({ at }) => at >= now - JUST_GONE && at <= now + AHEAD)
        .map(
          ({ at }): Arrival => ({
            routeId,
            mode,
            towards,
            directionId,
            tripId,
            vehicleId,
            at: new Date(at).toISOString(),
            crowding: here?.crowding ?? null,
            lateness: here?.lateness ?? null,
          }),
        );
    })
    .sort((a, b) => a.at.localeCompare(b.at));
}
