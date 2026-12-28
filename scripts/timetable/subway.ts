import type { Zip } from "./download.ts";
import { type LonLat, metres, readShapes, round } from "./shapes.ts";
import type { StopFile } from "./surface.ts";
import { commonest, count, middle, readDates, readTimes, type Trip } from "./trips.ts";
import { slug, stationOf } from "./words.ts";

const LINES = ["1", "2", "4", "5", "6"];
/** Metres from a platform. */
const AT_STATION = 120;
const NAMED_FOR_STATION = 600;

export interface LineFile {
  id: string;
  stationIds: string[];
  minutes: number[];
  towards: [string, string];
  shape: LonLat[];
}

export interface StationFile {
  id: string;
  name: string;
  lat: number;
  lon: number;
  lineIds: string[];
  platforms: {
    code: string;
    lineId: string;
    directionId: 0 | 1;
    towards: string;
    stepFree: boolean | null;
  }[];
  stopIds: string[];
}

type Draft = StationFile & { points: LonLat[] };

const stepFree = (said?: string) => (said === "1" ? true : said === "2" ? false : null);
const mean = (values: number[]) =>
  round(values.reduce((sum, value) => sum + value, 0) / values.length);

/** The subway and light rail lines. Their trips call at stations, not at platforms. */
export async function readSubway(zip: Zip, stops: StopFile[]) {
  const tripRows = new Map(
    (
      await zip.rows(
        "trips.txt",
        ["trip_id", "route_id", "service_id", "direction_id", "shape_id"],
        (row) => LINES.includes(row.route_id),
      )
    ).map((row) => [row.trip_id, row]),
  );
  const platformRows = await zip.rows("stops.txt", [
    "stop_id",
    "stop_name",
    "stop_lat",
    "stop_lon",
    "wheelchair_boarding",
  ]);
  const platforms = new Map(platformRows.map((row) => [row.stop_id, row]));
  const times = await readTimes(zip, tripRows, (id) => id);
  const dates = await readDates(zip);
  const nameOf = (code: string) => stationOf(platforms.get(code)?.stop_name ?? "");

  const lines: LineFile[] = [];
  const trips: Trip[] = [];
  const stations = new Map<string, Draft>();
  const shapeIds = new Map<string, string>();

  for (const lineId of LINES) {
    const mine = [...times].flatMap(([id, trip]) => {
      const row = tripRows.get(id);
      const directionId: 0 | 1 = row?.direction_id === "1" ? 1 : 0;
      return row?.route_id === lineId ? [{ ...trip, id, row, directionId }] : [];
    });

    // The run that most trains make one way is the whole line.
    const out = mine.filter((trip) => trip.directionId === 0);
    const runs = new Map<string, number>();
    for (const { pattern } of out) count(runs, pattern.stops.join(" "));
    const run = commonest(runs);
    if (!run) throw new Error(`Line ${lineId} has no trips`);
    const full = out.filter(({ pattern }) => pattern.stops.join(" ") === run);
    const order = run.split(" ").map(nameOf);
    const towards: [string, string] = [order.at(-1) ?? "", order[0] ?? ""];
    const drawn = new Map<string, number>();
    for (const { row } of full) count(drawn, row.shape_id);
    shapeIds.set(lineId, commonest(drawn) ?? "");
    const minutes = order.map((_, i) =>
      Number((middle(full.map(({ pattern }) => pattern.seconds[i] ?? 0)) / 60).toFixed(1)),
    );
    lines.push({ id: lineId, stationIds: order.map(slug), minutes, towards, shape: [] });

    const patterns = new Map<Trip["pattern"], Trip["pattern"]>();
    const faces = new Map<string, 0 | 1>();
    for (const { row, directionId, ...trip } of mine) {
      const codes = trip.pattern.stops;
      const pattern = patterns.get(trip.pattern) ?? {
        stops: codes.map((code) => slug(nameOf(code))),
        seconds: trip.pattern.seconds,
      };
      patterns.set(trip.pattern, pattern);
      for (const code of codes) faces.set(code, directionId);
      trips.push({
        ...trip,
        pattern,
        routeId: lineId,
        directionId,
        towards: nameOf(codes.at(-1) ?? ""),
        dates: dates.get(row.service_id) ?? new Set(),
      });
    }

    for (const [code, directionId] of [...faces].sort((a, b) => a[1] - b[1])) {
      const row = platforms.get(code);
      const name = nameOf(code);
      if (!order.includes(name)) throw new Error(`Platform ${code} isn't at a station of a line`);
      const station = stations.get(name) ?? newStation(name);
      stations.set(name, station);
      if (!station.lineIds.includes(lineId)) station.lineIds.push(lineId);
      station.points.push([Number(row?.stop_lon), Number(row?.stop_lat)]);
      station.platforms.push({
        code,
        lineId,
        directionId,
        towards: towards[directionId],
        stepFree: stepFree(row?.wheelchair_boarding),
      });
    }
  }

  const shapes = await readShapes(zip, new Set(shapeIds.values()));
  for (const line of lines) line.shape = shapes.get(shapeIds.get(line.id) ?? "") ?? [];
  const drafts = [...stations.values()].sort((a, b) => a.name.localeCompare(b.name));
  placeStops(stops, drafts);
  return { lines, trips, stations: drafts.map(finish) };
}

export const newStation = (name: string): Draft => ({
  id: slug(name),
  name,
  lat: 0,
  lon: 0,
  lineIds: [],
  platforms: [],
  stopIds: [],
  points: [],
});

const finish = ({ points, ...station }: Draft): StationFile => ({
  ...station,
  lat: mean(points.map(([, lat]) => lat)),
  lon: mean(points.map(([lon]) => lon)),
});

/** A stop is at a station when it's named for it and close, or is right outside. */
export function placeStops(stops: StopFile[], stations: Draft[]) {
  for (const stop of stops) {
    const name = slug(stop.name.replace(/\bMt\b/, "Mount"));
    const near = stations
      .map((station) => ({
        station,
        named: name.includes(`${station.id}-station`),
        away: Math.min(...station.points.map((point) => metres(point, [stop.lon, stop.lat]))),
      }))
      .filter(({ named, away }) => away <= (named ? NAMED_FOR_STATION : AT_STATION))
      .sort((a, b) => Number(b.named) - Number(a.named) || a.away - b.away);
    const station = near[0]?.station;
    if (!station) continue;
    stop.stationId = station.id;
    station.stopIds.push(stop.id);
  }
}
