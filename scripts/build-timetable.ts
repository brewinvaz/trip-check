/**
 * Turns the TTC's timetables from Toronto Open Data into the small files the server reads.
 *   node scripts/build-timetable.ts <folder>
 * SURFACE_ZIP and SUBWAY_ZIP name files on disk to use instead of downloading.
 * It needs no packages, so the Docker image can run it before the app's code is copied.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { type AboutFile, datesOf } from "./timetable/about.ts";
import { download, SUBWAY, SURFACE, Zip } from "./timetable/download.ts";
import { packTrips } from "./timetable/pack.ts";
import { readSubway } from "./timetable/subway.ts";
import { readSurface } from "./timetable/surface.ts";

function atLeast(what: string, found: number, expected: number) {
  if (found < expected) throw new Error(`Only ${found} ${what}: the download looks incomplete`);
}

const folder = process.argv[2] ?? "";
if (!folder) throw new Error("Say where to put the files: node scripts/build-timetable.ts data");
const began = Date.now();
await mkdir(folder, { recursive: true });

/** Lets `read` use a download, and deletes it after. */
async function from<T>(name: string, file: string | undefined, read: (zip: Zip) => Promise<T>) {
  if (file) return { changed: "", ...(await read(await Zip.open(file))) };
  const path = join(folder, `${name}.zip`);
  try {
    const { zip, changed } = await download(name, path);
    return { changed, ...(await read(zip)) };
  } finally {
    await rm(path, { force: true });
  }
}

const surface = await from(SURFACE, process.env.SURFACE_ZIP, readSurface);
const subway = await from(SUBWAY, process.env.SUBWAY_ZIP, (zip) => readSubway(zip, surface.stops));
const about: AboutFile = {
  changed: { surface: surface.changed, subway: subway.changed },
  surface: datesOf(surface.trips),
  subway: datesOf(subway.trips),
  counts: {
    routes: surface.routes.length,
    stops: surface.stops.length,
    stations: subway.stations.length,
    lines: subway.lines.length,
    trips: surface.trips.length,
  },
};
atLeast("routes", about.counts.routes, 150);
atLeast("stops", about.counts.stops, 7000);
atLeast("stations", about.counts.stations, 100);
atLeast("trips", about.counts.trips, 50_000);

const files = {
  routes: surface.routes,
  stops: surface.stops,
  paths: surface.paths,
  lines: subway.lines,
  stations: subway.stations,
  trips: packTrips(subway.trips, surface.trips),
  about,
};
for (const [name, data] of Object.entries(files)) {
  const text = JSON.stringify(data);
  await writeFile(join(folder, `${name}.json`), text);
  console.log(`${name}.json: ${Math.round(text.length / 1024)} KB`);
}
console.log(
  `${about.counts.routes} routes, ${about.counts.stops} stops and ${about.counts.stations} stations`,
  `from ${about.surface.from} to ${about.surface.to} in ${Math.round((Date.now() - began) / 1000)} s`,
);
