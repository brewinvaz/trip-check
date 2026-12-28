import type {
  Line,
  Network,
  Place,
  RideOption,
  Route,
  RouteAnswer,
  Station,
  Stop,
} from "@/lib/types";
import { away } from "./away";
import { timetable } from "./files";

/** Subway lines first, then by number. */
export const getRoutes = async (): Promise<Route[]> => [...timetable().routes.values()];

export async function getRoute(id: string): Promise<RouteAnswer | null> {
  const { routes, paths, stops } = timetable();
  const route = routes.get(id);
  if (!route) return null;
  const ways = (paths.get(id) ?? []).map(({ runs: _, ...path }) => path);
  const used = new Set(ways.flatMap(({ stopIds }) => stopIds));
  return {
    route,
    paths: ways,
    stops: Object.fromEntries(
      [...used].flatMap((stopId) => {
        const stop = stops.get(stopId);
        return stop ? [[stopId, stop]] : [];
      }),
    ),
  };
}

export const getStop = async (id: string): Promise<Stop | null> =>
  timetable().stops.get(id) ?? null;
export const getStation = async (id: string): Promise<Station | null> =>
  timetable().stations.get(id) ?? null;
export const getStations = async (): Promise<Station[]> => [...timetable().stations.values()];
export const getLines = async (): Promise<Line[]> => [...timetable().lines.values()];

export async function getNetwork(): Promise<Network> {
  const { lines, stations, routes, paths } = timetable();
  return {
    lines: [...lines.values()],
    stations: [...stations.values()].map(({ id, name, lat, lon, lineIds }) => ({
      id,
      name,
      lat,
      lon,
      lineIds,
    })),
    routes: [...routes.values()].flatMap(({ id, mode }) =>
      mode === "subway"
        ? []
        : [
            {
              id,
              mode,
              shapes: (paths.get(id) ?? []).flatMap(({ shape, branches }) => [shape, ...branches]),
            },
          ],
    ),
  };
}

const placeOf = ({ id, stationId }: Stop): Place =>
  stationId ? { kind: "station", id: stationId } : { kind: "stop", id };

const spotOf = (one: { lat: number; lon: number }): [number, number] => [one.lat, one.lon];

/** The buses and streetcars that leave a stop. */
function fromStop(stop: Stop): RideOption[] {
  const { routes, paths, stops } = timetable();
  return stop.routeIds.flatMap((routeId) =>
    (paths.get(routeId) ?? []).flatMap((path): RideOption[] => {
      const at = path.stopIds.indexOf(stop.id);
      const reached = new Set<number>();
      for (const run of path.runs) {
        const here = run.indexOf(at);
        if (here >= 0) for (const next of run.slice(here + 1)) reached.add(next);
      }
      reached.delete(at);
      if (!reached.size) return [];
      const mode = routes.get(routeId)?.mode ?? "bus";
      const { directionId, towards } = path;
      const to = [...reached]
        .sort((a, b) => a - b)
        .flatMap((next) => {
          const stop = stops.get(path.stopIds[next] ?? "");
          if (!stop) return [];
          return [{ id: stop.id, name: stop.name, place: placeOf(stop), at: spotOf(stop) }];
        });
      const from = { fromId: stop.id, fromName: stop.name, fromAt: spotOf(stop) };
      return [{ routeId, mode, directionId, towards, ...from, to }];
    }),
  );
}

/** Trains both ways, then what leaves from the stops outside. */
function fromStation(station: Station): RideOption[] {
  const { lines, stations, stops } = timetable();
  const trains = station.lineIds.flatMap((lineId) => {
    const line = lines.get(lineId);
    const at = line?.stationIds.indexOf(station.id) ?? -1;
    if (!line || at < 0) return [];
    const ways = [line.stationIds.slice(at + 1), line.stationIds.slice(0, at).reverse()];
    return ways.flatMap((ids, way): RideOption[] => {
      if (!ids.length) return [];
      const directionId = way === 1 ? 1 : 0;
      return [
        {
          routeId: lineId,
          mode: "subway",
          directionId,
          towards: line.towards[directionId],
          fromId: station.id,
          fromName: station.name,
          fromAt: spotOf(station),
          to: ids.map((id) => {
            const one = stations.get(id);
            const at = one && spotOf(one);
            return { id, name: one?.name ?? id, place: { kind: "station", id }, at };
          }),
        },
      ];
    });
  });

  // A route can pass several stops outside one station, so the closest is offered.
  const surface = new Map<string, RideOption>();
  const near = station.stopIds
    .flatMap((id) => stops.get(id) ?? [])
    .sort((a, b) => away(station, a) - away(station, b));
  for (const option of near.flatMap(fromStop)) {
    // The end of a route, one stop before the platform.
    if (option.to.every(({ place }) => place.id === station.id)) continue;
    const key = `${option.routeId} ${option.directionId}`;
    if (!surface.has(key)) surface.set(key, option);
  }
  const byNumber = [...surface.values()].sort((a, b) => Number(a.routeId) - Number(b.routeId));
  return [...trains, ...byNumber];
}

/** The routes that leave from a place, and where each one goes after it. */
export async function rideOptions(place: Place): Promise<RideOption[]> {
  const { stations, stops } = timetable();
  if (place.kind === "station") {
    const station = stations.get(place.id);
    return station ? fromStation(station) : [];
  }
  const stop = stops.get(place.id);
  return stop ? fromStop(stop) : [];
}
