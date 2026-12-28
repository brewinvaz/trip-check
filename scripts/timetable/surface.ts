import type { Zip } from "./download.ts";
import { type PathDraft, type PathFile, pathOf, type SurfaceTrip } from "./paths.ts";
import { readShapes, round } from "./shapes.ts";
import { readDates, readTimes } from "./trips.ts";
import { calm, readSign, stopName } from "./words.ts";

export interface RouteFile {
  id: string;
  name: string;
  mode: "bus" | "streetcar";
  tags: ("express" | "night")[];
}

export interface StopFile {
  /** The number on the pole. */
  id: string;
  /** What the live feeds call it. */
  feedId: string;
  name: string;
  lat: number;
  lon: number;
  routeIds: string[];
  stationId: string | null;
}

const STREETCAR = "0";
const BUS = "3";
const byNumber = (a: string, b: string) => Number(a) - Number(b);

function tagsOf(route: number): RouteFile["tags"] {
  if (route >= 300 && route < 400) return ["night"];
  return route >= 900 && route < 1000 ? ["express"] : [];
}

async function drawPaths(zip: Zip, drafts: { routeId: string; path: PathDraft }[]) {
  const drawn = await readShapes(zip, new Set(drafts.flatMap(({ path }) => path.shapeIds)));
  const paths: Record<string, PathFile[]> = {};
  for (const { routeId, path } of drafts) {
    const { shapeIds, ...rest } = path;
    const [shape = [], ...branches] = shapeIds.flatMap((id) => {
      const points = drawn.get(id);
      return points ? [points] : [];
    });
    paths[routeId] = [...(paths[routeId] ?? []), { ...rest, shape, branches }].sort(
      (a, b) => a.directionId - b.directionId,
    );
  }
  return paths;
}

/** Buses and streetcars. */
export async function readSurface(zip: Zip) {
  // Routes 1 to 6 are buses that stand in for a subway line, and riders don't look them up.
  const routeRows = await zip.rows(
    "routes.txt",
    ["route_id", "route_long_name", "route_type"],
    (row) => Number(row.route_id) > 6 && [STREETCAR, BUS].includes(row.route_type),
  );
  const known = new Set(routeRows.map((row) => row.route_id));
  const tripRows = new Map(
    (
      await zip.rows(
        "trips.txt",
        ["trip_id", "route_id", "service_id", "trip_headsign", "direction_id", "shape_id"],
        (row) => known.has(row.route_id) && row.trip_headsign !== "NOT IN SERVICE",
      )
    ).map((row) => [row.trip_id, row]),
  );
  const stopRows = await zip.rows("stops.txt", [
    "stop_id",
    "stop_code",
    "stop_name",
    "stop_lat",
    "stop_lon",
  ]);
  const poles = new Map(stopRows.map((row) => [row.stop_id, row.stop_code || row.stop_id]));
  const names = new Map(stopRows.map((row) => [row.stop_code || row.stop_id, row.stop_name]));
  const times = await readTimes(zip, tripRows, (id) => poles.get(id) ?? id);
  const dates = await readDates(zip);

  const trips = [...times].map(([id, timed]): SurfaceTrip => {
    const row = tripRows.get(id);
    const sign = row?.trip_headsign ?? "";
    const last = stopName(names.get(timed.pattern.stops.at(-1) ?? "") ?? "");
    return {
      ...timed,
      id,
      routeId: row?.route_id ?? "",
      directionId: row?.direction_id === "1" ? 1 : 0,
      towards: readSign(sign).towards || last,
      dates: dates.get(row?.service_id ?? "") ?? new Set(),
      sign,
      shapeId: row?.shape_id ?? "",
    };
  });
  const ways = [...Map.groupBy(trips, (trip) => `${trip.routeId} ${trip.directionId}`)];
  const paths = await drawPaths(
    zip,
    ways.map(([key, group]) => {
      const [routeId = "", direction] = key.split(" ");
      return { routeId, path: pathOf(direction === "1" ? 1 : 0, group) };
    }),
  );

  const served = new Map<string, Set<string>>();
  for (const [routeId, both] of Object.entries(paths)) {
    for (const stopId of both.flatMap((way) => way.stopIds)) {
      served.set(stopId, (served.get(stopId) ?? new Set()).add(routeId));
    }
  }
  const stops = stopRows.flatMap((row): StopFile[] => {
    const id = row.stop_code || row.stop_id;
    const routeIds = [...(served.get(id) ?? [])].sort(byNumber);
    const at = { lat: round(Number(row.stop_lat)), lon: round(Number(row.stop_lon)) };
    const name = stopName(row.stop_name);
    return routeIds.length
      ? [{ id, feedId: row.stop_id, name, ...at, routeIds, stationId: null }]
      : [];
  });
  const routes = routeRows
    .filter((row) => paths[row.route_id])
    .map(
      (row): RouteFile => ({
        id: row.route_id,
        name: calm(row.route_long_name),
        mode: row.route_type === STREETCAR ? "streetcar" : "bus",
        tags: tagsOf(Number(row.route_id)),
      }),
    )
    .sort((a, b) => byNumber(a.id, b.id));
  return { routes, stops, paths, trips };
}
