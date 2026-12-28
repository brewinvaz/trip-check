import { isGap, type SpacedTrip, spacingOf, steadyGap, usualOf } from "@/lib/feeds/spacing";
import { gapsAround, getRoute } from "@/lib/server/timetable";
import type { RouteLive, RoutePath, Spacing, Vehicle } from "@/lib/types";
import { getPredictions } from "./predictions";
import { getVehicles } from "./vehicles";

/** The vehicles of one route, and how evenly they are spaced in each direction. */
export async function getRouteLive(routeId: string): Promise<RouteLive> {
  const [{ feed, vehicles }, predicted, route] = await Promise.all([
    getVehicles(),
    getPredictions(),
    getRoute(routeId),
  ]);
  const ours = vehicles.filter((vehicle) => vehicle.routeId === routeId);
  const paths = route?.paths ?? [];
  if (predicted.feed.state !== "live") {
    return { feed, vehicles: ours, spacing: paths.map(({ directionId }) => unknown(directionId)) };
  }
  const now = Date.now();
  const started = new Map(ours.map((vehicle) => [vehicle.tripId, vehicle]));
  const spacing = paths.map((path) =>
    checked(
      path,
      predicted.predictions
        .filter((trip) => trip.routeId === routeId && trip.directionId === path.directionId)
        .map(({ tripId, stops }) => ({ vehicleId: idOf(started.get(tripId)), stops })),
      now,
      routeId,
    ),
  );
  return { feed, vehicles: ours, spacing: await Promise.all(spacing) };
}

const idOf = (vehicle: Vehicle | undefined) => vehicle?.id ?? null;

const unknown = (directionId: RoutePath["directionId"]): Spacing => ({
  directionId,
  vehicles: [],
  bunches: null,
  gaps: null,
});

/** A long wait counts only against the usual one at that stop and time of day. */
async function checked(
  path: RoutePath,
  trips: SpacedTrip[],
  now: number,
  routeId: string,
): Promise<Spacing> {
  const spacing = spacingOf(path, trips, now);
  const gaps = await Promise.all(
    spacing.gaps.map(async (gap) => {
      const around = await gapsAround(routeId, path.directionId, gap.stopId, new Date(now));
      return isGap(gap, usualOf(around)) ? [{ ...gap, usual: steadyGap(around) }] : [];
    }),
  );
  return { ...spacing, gaps: gaps.flat() };
}
