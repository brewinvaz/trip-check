/**
 * Turns the TTC's timetables from Toronto Open Data into the small files the server reads.
 *   node scripts/build-timetable.ts <folder>
 * SURFACE_ZIP and SUBWAY_ZIP name files on disk to use instead of downloading.
 * It needs no packages, so the Docker image can run it before the app's code is copied.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { openTimetable } from "./timetable/download.ts";
import { packTrips } from "./timetable/pack.ts";
import { readSubway } from "./timetable/subway.ts";
import { readSurface } from "./timetable/surface.ts";

/** The live bus and streetcar feeds use the trip and stop ids of this one. */
const SURFACE = "surface-routes-and-schedules-for-bustime";
const EVERYTHING = "ttc-routes-and-schedules";

function atLeast(what: string, found: number, expected: number) {
  if (found < expected) throw new Error(`Only ${found} ${what}: the download looks incomplete`);
}

const folder = process.argv[2];
if (!folder) throw new Error("Say where to put the files: node scripts/build-timetable.ts data");
const began = Date.now();

const surface = await readSurface(await openTimetable(SURFACE, process.env.SURFACE_ZIP));
const subway = await readSubway(
  await openTimetable(EVERYTHING, process.env.SUBWAY_ZIP),
  surface.stops,
);
atLeast("routes", surface.routes.length, 150);
atLeast("stops", surface.stops.length, 7000);
atLeast("stations", subway.stations.length, 100);
atLeast("trips", surface.trips.length, 50_000);

await mkdir(folder, { recursive: true });
const files = {
  routes: surface.routes,
  stops: surface.stops,
  paths: surface.paths,
  lines: subway.lines,
  stations: subway.stations,
  trips: packTrips([...subway.trips, ...surface.trips]),
};
for (const [name, data] of Object.entries(files)) {
  const text = JSON.stringify(data);
  await writeFile(join(folder, `${name}.json`), text);
  console.log(`${name}.json: ${Math.round(text.length / 1024)} KB`);
}
console.log(
  `${surface.routes.length} routes, ${surface.stops.length} stops and ${subway.stations.length} stations`,
  `in ${Math.round((Date.now() - began) / 1000)} s`,
);
