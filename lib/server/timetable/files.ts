import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LINES } from "@/lib/lines";
import type { Line, Route, RoutePath, Station, Stop } from "@/lib/types";
import type { TripsFile } from "@/scripts/timetable/pack";
import type { PathFile } from "@/scripts/timetable/paths";
import type { LineFile } from "@/scripts/timetable/subway";
import type { RouteFile, StopFile } from "@/scripts/timetable/surface";
import { TripTable } from "./trips";

/** `runs` are the stops that trips really make, as places in `stopIds`. */
export type Path = RoutePath & { runs: number[][] };

export interface Timetable {
  routes: Map<string, Route>;
  stops: Map<string, Stop>;
  /** The number on the pole, by what the live feeds call the stop. */
  poles: Map<string, string>;
  stations: Map<string, Station>;
  lines: Map<string, Line>;
  /** Buses and streetcars only. */
  paths: Map<string, Path[]>;
}

const COLORS = {
  bus: { color: "#d11f2f", textColor: "#ffffff" },
  streetcar: { color: "#1d5bd0", textColor: "#ffffff" },
};

const pathTo = (name: string) =>
  join(/* turbopackIgnore: true */ process.env.DATA_DIR || "data", `${name}.json`);

function read<T>(name: string, empty: T): T {
  try {
    return JSON.parse(readFileSync(pathTo(name), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return empty;
  }
}

function load(): Timetable {
  const lines = read<LineFile[]>("lines", []).flatMap((line): Line[] => {
    const about = LINES.find(({ id }) => id === line.id);
    return about ? [{ ...about, ...line }] : [];
  });
  const subway = lines.map(
    ({ id, name, color, textColor }): Route => ({
      id,
      name,
      mode: "subway",
      color,
      textColor,
      tags: [],
    }),
  );
  const surface = read<RouteFile[]>("routes", []).map(
    (route): Route => ({ ...route, ...COLORS[route.mode] }),
  );
  const stops = read<StopFile[]>("stops", []);
  const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((it) => [it.id, it]));
  return {
    routes: byId([...subway, ...surface]),
    stops: byId(stops.map(({ feedId: _, ...stop }): Stop => stop)),
    poles: new Map(stops.map(({ feedId, id }) => [feedId, id])),
    stations: byId(read<Station[]>("stations", [])),
    lines: byId(lines),
    paths: new Map(Object.entries(read<Record<string, PathFile[]>>("paths", {}))),
  };
}

/** Pages and API routes are bundled apart, and must not each hold a copy. */
const held = globalThis as typeof globalThis & {
  tripCheckTimetable?: Timetable;
  tripCheckTrips?: Promise<TripTable>;
};

export function timetable(): Timetable {
  if (held.tripCheckTimetable) return held.tripCheckTimetable;
  const loaded = load();
  // Files that aren't there yet are looked for again on the next request.
  if (loaded.routes.size) held.tripCheckTimetable = loaded;
  else console.warn("There is no timetable. Make it with: npm run timetable");
  return loaded;
}

const NO_TRIPS: TripsFile = {
  stops: [],
  towards: [],
  running: [],
  patterns: { length: [], stop: [], seconds: [] },
  groups: [],
  trips: { id: [], start: [], towards: [], service: [], pattern: [] },
};

/** Every trip's times. They are the largest part, so they wait until something asks. */
export function trips(): Promise<TripTable> {
  held.tripCheckTrips ??= readFile(pathTo("trips"), "utf8").then(
    (text) => new TripTable(JSON.parse(text) as TripsFile),
    () => {
      held.tripCheckTrips = undefined;
      return new TripTable(NO_TRIPS);
    },
  );
  return held.tripCheckTrips;
}
