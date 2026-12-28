import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LINES } from "@/lib/lines";
import type { Line, Route, RoutePath, Station, Stop } from "@/lib/types";
import type { AboutFile } from "@/scripts/timetable/about";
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

const deployed = () => process.env.DATA_DIR || "data";
const pathTo = (folder: string, name: string) =>
  join(/* turbopackIgnore: true */ folder, `${name}.json`);

function read<T>(folder: string, name: string, empty: T): T {
  try {
    return JSON.parse(readFileSync(pathTo(folder, name), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return empty;
  }
}

function load(folder: string): Timetable {
  const lines = read<LineFile[]>(folder, "lines", []).flatMap((line): Line[] => {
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
  const surface = read<RouteFile[]>(folder, "routes", []).map(
    (route): Route => ({ ...route, ...COLORS[route.mode] }),
  );
  const stops = read<StopFile[]>(folder, "stops", []);
  const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((it) => [it.id, it]));
  return {
    routes: byId([...subway, ...surface]),
    stops: byId(stops.map(({ feedId: _, ...stop }): Stop => stop)),
    poles: new Map(stops.map(({ feedId, id }) => [feedId, id])),
    stations: byId(read<Station[]>(folder, "stations", [])),
    lines: byId(lines),
    paths: new Map(Object.entries(read<Record<string, PathFile[]>>(folder, "paths", {}))),
  };
}

/** Pages and API routes are bundled apart, and must not each hold a copy. */
const held = globalThis as typeof globalThis & {
  tripCheckTimetable?: Timetable;
  tripCheckTrips?: Promise<TripTable>;
  tripCheckAbout?: AboutFile | null;
};

export function timetable(): Timetable {
  if (held.tripCheckTimetable) return held.tripCheckTimetable;
  const loaded = load(deployed());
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

const readTrips = async (folder: string) =>
  new TripTable(JSON.parse(await readFile(pathTo(folder, "trips"), "utf8")) as TripsFile);

/** Every trip's times. They are the largest part, so they wait until something asks. */
export function trips(): Promise<TripTable> {
  held.tripCheckTrips ??= readTrips(deployed()).catch(() => {
    held.tripCheckTrips = undefined;
    return new TripTable(NO_TRIPS);
  });
  return held.tripCheckTrips;
}

export const readAbout = (folder: string) => read<AboutFile | null>(folder, "about", null);

/** Which downloads the timetable in use is from, or null when it doesn't say. */
export function about(): AboutFile | null {
  held.tripCheckAbout ??= readAbout(deployed());
  return held.tripCheckAbout;
}

export interface Loaded {
  timetable: Timetable;
  trips: TripTable;
  about: AboutFile;
}

export async function loadFolder(folder: string): Promise<Loaded> {
  const from = readAbout(folder);
  if (!from) throw new Error("the new files are incomplete");
  return { timetable: load(folder), trips: await readTrips(folder), about: from };
}

/** The next request gets the new timetable, and the old one leaves the memory. */
export function replaceTimetable(next: Loaded): void {
  held.tripCheckTimetable = next.timetable;
  held.tripCheckTrips = Promise.resolve(next.trips);
  held.tripCheckAbout = next.about;
}
