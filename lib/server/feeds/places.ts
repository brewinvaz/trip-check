import { dueSoon, withoutCancelled } from "@/lib/feeds/cancelled";
import { getLines, getRoutes, getStation, getStop, scheduledAt } from "@/lib/server/timetable";
import type { StationAnswer, StopAnswer } from "@/lib/types";
import { getArrivals } from "./arrivals";
import { getTrainTimes } from "./next-trains";

/** Everything a stop's screen shows, or null when there is no such stop. */
export async function getStopAnswer(id: string): Promise<StopAnswer | null> {
  const stop = await getStop(id);
  if (!stop) return null;
  const [routes, { feed, arrivals, cancelled }] = await Promise.all([getRoutes(), getArrivals(id)]);
  const coming = [...new Set(arrivals.map(({ routeId }) => routeId))];
  return {
    stop,
    routes: routes.filter((route) => stop.routeIds.includes(route.id)),
    feed,
    arrivals,
    cancelled: dueSoon(cancelled, Date.now()),
    scheduled: withoutCancelled(await scheduledAt(id, coming, new Date()), cancelled),
  };
}

/** Everything a station's screen shows, or null when there is no such station. */
export async function getStationAnswer(id: string): Promise<StationAnswer | null> {
  const station = await getStation(id);
  if (!station) return null;
  const [lines, routes, found, trains] = await Promise.all([
    getLines(),
    getRoutes(),
    Promise.all(station.stopIds.map(getStop)),
    getTrainTimes(station),
  ]);
  const stops = found.filter((stop) => stop !== null);
  const here = new Set(stops.flatMap(({ routeIds }) => routeIds));
  return {
    station,
    lines: lines.filter((line) => station.lineIds.includes(line.id)),
    routes: routes.filter((route) => here.has(route.id) && route.mode !== "subway"),
    stops,
    trains,
  };
}
