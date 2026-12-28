import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import * as timetable from "@/lib/server/timetable";
import { loadFolder, replaceTimetable } from "@/lib/server/timetable/files";
import { atToronto, clock } from "@/lib/time";
import type { Ride } from "@/lib/types";
import { packTrips } from "@/scripts/timetable/pack";

const MONDAY = "2026-12-28";
const TUESDAY = "2026-12-29";
const at = (date: string, hour: number, minute = 0) => atToronto(date, hour * 60 + minute);

const stop = (id: string, name: string, lat: number, stationId: string | null = null) => ({
  id,
  feedId: `f${id}`,
  name,
  lat,
  lon: -79.4,
  routeIds: ["7"],
  stationId,
});
const station = (id: string, name: string, lat: number, stopIds: string[] = []) => ({
  id,
  name,
  lat,
  lon: -79.4,
  lineIds: ["1"],
  platforms: [],
  stopIds,
});
const path = { name: "Northbound", towards: "Steeles", shape: [], branches: [] };
const ride: Ride = {
  kind: "ride",
  routeId: "7",
  mode: "bus",
  directionId: 0,
  fromId: "100",
  toId: "300",
};

beforeAll(async () => {
  // Before the files are there, everything is empty.
  process.env.DATA_DIR = await mkdtemp(join(tmpdir(), "timetable-"));
  expect(await timetable.getRoutes()).toEqual([]);
  expect(await timetable.usualGap("7", 0, "100", new Date())).toBeNull();
  expect((await timetable.search("king")).stops).toEqual([]);
  expect(await timetable.routeHours("7", new Date())).toEqual([]);

  const pattern = { stops: ["100", "200", "300"], seconds: [0, 300, 660] };
  const short = { stops: ["100", "200"], seconds: [0, 300] };
  const trains = { stops: ["king", "finch"], seconds: [0, 1800] };
  const every = (from: number, to: number, gap: number) =>
    Array.from({ length: (to - from) / gap + 1 }, (_, i) => (from + i * gap) * 60);
  const dates = new Set([MONDAY, TUESDAY, "2026-12-30"]);
  const files = {
    routes: [
      { id: "7", name: "Bathurst", mode: "bus", tags: [] },
      { id: "307", name: "Bathurst Night", mode: "bus", tags: ["night"] },
      { id: "73", name: "Royal York", mode: "bus", tags: [] },
    ],
    stops: [
      stop("100", "Bathurst St at King St West", 43.64, "king"),
      stop("200", "Bathurst St at Dundas St West", 43.65),
      stop("300", "Bathurst St at Bloor St West", 43.66),
    ],
    stations: [station("king", "King", 43.641, ["100"]), station("finch", "Finch", 43.78)],
    lines: [
      {
        id: "1",
        stationIds: ["king", "finch"],
        minutes: [0, 30],
        towards: ["Finch", "King"],
        shape: [],
      },
    ],
    paths: {
      "7": [
        {
          ...path,
          directionId: 0,
          stopIds: ["100", "200", "300"],
          minutes: [0, 5, 11],
          runs: [
            [0, 1, 2],
            [0, 1],
          ],
        },
      ],
    },
    trips: packTrips([
      ...every(6 * 60, 25 * 60, 10).map((start, i) => ({
        id: String(1000 + i),
        routeId: "7",
        directionId: 0 as const,
        towards: "Steeles",
        start,
        pattern,
        dates,
      })),
      {
        id: "5",
        routeId: "7",
        directionId: 0,
        towards: "Dundas",
        start: 8 * 3600 + 300,
        pattern: short,
        dates: new Set([MONDAY]),
      },
      {
        // The id of a bus above, in the other download.
        id: "1000",
        routeId: "1",
        directionId: 0,
        towards: "Finch",
        start: 8 * 3600,
        pattern: trains,
        dates,
      },
      // A night is split between two days: 1:30 is late on Monday, and 4:45 is early on Tuesday.
      ...[4.75, 25.5].map((hour, i) => ({
        id: String(9000 + i),
        routeId: "307",
        directionId: 0 as const,
        towards: "Steeles",
        start: hour * 3600,
        pattern,
        dates,
      })),
    ]),
  };
  for (const [name, data] of Object.entries(files)) {
    await writeFile(join(process.env.DATA_DIR, `${name}.json`), JSON.stringify(data));
  }
});

describe("scheduled times", () => {
  it("lists the next departures, soonest first", async () => {
    const times = await timetable.nextScheduled("100", "7", 0, at(MONDAY, 8, 1), 3);
    expect(times.map(clock)).toEqual(["8:05 am", "8:10 am", "8:20 am"]);
  });

  it("goes on after midnight with the day before's trips", async () => {
    const times = await timetable.nextScheduled("100", "7", 0, at(TUESDAY, 0, 45), 3);
    expect(times.map(clock)).toEqual(["12:50 am", "1:00 am", "6:00 am"]);
  });

  it("doesn't offer a trip that ends at the stop", async () => {
    const times = await timetable.nextScheduled("200", "7", 0, at(MONDAY, 8, 6), 1);
    expect(times.map(clock)).toEqual(["8:15 am"]);
  });

  it("uses a usual weekday past the end of the timetable", async () => {
    const times = await timetable.nextScheduled("100", "7", 0, at("2027-01-13", 8, 1), 1);
    expect(times.map(clock)).toEqual(["8:10 am"]);
  });

  it("leaves out the routes that have live times", async () => {
    expect(await timetable.scheduledAt("100", ["7"], at(MONDAY, 8, 1))).toEqual([]);
    const shown = await timetable.scheduledAt("100", [], at(MONDAY, 8, 1));
    expect(shown.map(({ towards, times }) => [towards, times.length])).toEqual([
      ["Dundas", 1],
      ["Steeles", 2],
    ]);
  });
});

describe("going another way", () => {
  const king = () => timetable.pointOf({ kind: "station", id: "king" }) ?? { lat: 0, lon: 0 };
  const bloor = () => timetable.pointOf({ kind: "stop", id: "300" }) ?? { lat: 0, lon: 0 };

  it("finds a route from near one place to near another, with the walks", () => {
    expect(timetable.directWays(king(), bloor(), "1")).toEqual([
      {
        routeId: "7",
        mode: "bus",
        directionId: 0,
        from: { id: "100", name: "Bathurst St at King St West" },
        to: { id: "300", name: "Bathurst St at Bloor St West" },
        walkBefore: 2,
        walkAfter: 0,
      },
    ]);
  });

  it("finds nothing the wrong way round, too far away, or on the route that is hit", () => {
    expect(timetable.directWays(bloor(), king(), "1")).toEqual([]);
    expect(timetable.directWays(king(), { ...bloor(), lat: 43.67 }, "1")).toEqual([]);
    expect(timetable.directWays(king(), bloor(), "7")).toEqual([]);
  });
});

describe("rides", () => {
  it("times a ride, and nothing the wrong way round", async () => {
    expect(await timetable.rideMinutes(ride, at(MONDAY, 12))).toBe(11);
    expect(
      await timetable.rideMinutes({ ...ride, fromId: "300", toId: "100" }, at(MONDAY, 12)),
    ).toBeNull();
  });

  it("knows the usual gap at a stop, and at the station it belongs to", async () => {
    expect(await timetable.usualGap("7", 0, "100", at(MONDAY, 12))).toBe(10);
    expect(await timetable.usualGap("7", 0, "king", at(MONDAY, 12))).toBe(10);
  });

  it("gives the first and last trips of the service day", async () => {
    const [north] = await timetable.routeHours("7", at(TUESDAY, 0, 30));
    expect(north?.first && clock(north.first)).toBe("6:00 am");
    expect(north?.last).toBe(at(TUESDAY, 1).toISOString());
    expect(north?.every).toEqual([10, 10]);
  });

  it("gives the first and last trips of one night", async () => {
    for (const now of [at(MONDAY, 9), at(MONDAY, 16), at(TUESDAY, 2)]) {
      const [north] = await timetable.routeHours("307", now);
      expect(north?.first).toBe(at(TUESDAY, 1, 30).toISOString());
      expect(north?.last).toBe(at(TUESDAY, 4, 45).toISOString());
    }
  });

  it("offers only later stops, and changes at the station", async () => {
    const options = await timetable.rideOptions({ kind: "stop", id: "200" });
    expect(options.map(({ to }) => to.map(({ id }) => id))).toEqual([["300"]]);
    const all = await timetable.rideOptions({ kind: "station", id: "king" });
    expect(all.map(({ routeId, fromId }) => [routeId, fromId])).toEqual([
      ["1", "king"],
      ["7", "100"],
    ]);
  });
});

describe("live trips", () => {
  it("finds a trip, its end and when it is due", async () => {
    const lookup = await timetable.feedLookup();
    expect(lookup.stop("f200")).toBe("200");
    expect(lookup.trip("1000")).toEqual({
      routeId: "7",
      directionId: 0,
      towards: "Steeles",
      lastStopId: "300",
    });
    expect(lookup.trip("99")).toBeNull();
    const due = lookup.due("1000", "200", at(MONDAY, 6, 9));
    expect(due).toEqual(at(MONDAY, 6, 5));
  });

  it("finds the day of a trip after midnight", async () => {
    const lookup = await timetable.feedLookup();
    expect(lookup.due("1114", "100", at(TUESDAY, 1, 4))).toEqual(at(TUESDAY, 1));
  });
});

describe("finding places", () => {
  it("matches words in any order, and numbers", async () => {
    const byWords = await timetable.search("dundas and bathurst");
    expect(byWords.stops.map(({ id }) => id)).toEqual(["200"]);
    expect((await timetable.search("300")).stops.map(({ id }) => id)).toEqual(["300"]);
    expect((await timetable.search("7")).routes.map(({ id }) => id)).toEqual(["7", "73"]);
    expect((await timetable.search("king stn")).stations.map(({ id }) => id)).toEqual(["king"]);
    expect(await timetable.search("  ")).toEqual({ routes: [], stations: [], stops: [] });
  });

  it("finds a route by the number and letter on the front of a bus", async () => {
    const routes = async (typed: string) =>
      (await timetable.search(typed)).routes.map(({ id }) => id);
    expect(await routes("7g")).toEqual(["7"]);
    expect(await routes("7G")).toEqual(["7"]);
    expect(await routes("7a bathurst")).toEqual(["7"]);
    expect(await routes("8g")).toEqual([]);
    expect(await routes("7gg")).toEqual([]);
    expect(await routes("7g dundas")).toEqual([]);
  });

  it("lists what is close, closest first", async () => {
    const found = await timetable.nearby(43.6405, -79.4);
    expect(found.stations.map(({ station: { id } }) => id)).toEqual(["king"]);
    expect(found.stops.map(({ stop: { id } }) => id)).toEqual(["100"]);
    expect((await timetable.nearby(45.5, -73.6)).stops).toEqual([]);
  });
});

describe("a trip with an id that the timetable doesn't have", () => {
  it("is placed by its route and the stops still to come", async () => {
    const { guess } = await timetable.feedLookup();
    expect(guess("7", ["200", "300"])).toEqual({
      routeId: "7",
      directionId: 0,
      towards: "Steeles",
      lastStopId: "300",
    });
    expect(guess("7", ["100", "200"])?.towards).toBe("Dundas");
    expect(guess("7", ["elsewhere", "far", "200"])).toBeNull();
    expect(guess("99", ["200"])).toBeNull();
  });
});

describe("changing to a new timetable", () => {
  it("answers from the new one at once", async () => {
    const folder = process.env.DATA_DIR ?? "";
    await expect(loadFolder(folder)).rejects.toThrow("incomplete");
    const dates = { from: MONDAY, to: TUESDAY };
    const about = { changed: { surface: "1", subway: "1" }, surface: dates, subway: dates };
    await writeFile(join(folder, "about.json"), JSON.stringify(about));
    const renamed = [{ id: "7", name: "Bathurst North", mode: "bus", tags: [] }];
    await writeFile(join(folder, "routes.json"), JSON.stringify(renamed));

    const next = await loadFolder(folder);
    expect((await timetable.getRoute("7"))?.route.name).toBe("Bathurst");
    replaceTimetable(next);
    expect((await timetable.getRoute("7"))?.route.name).toBe("Bathurst North");
  });
});
