import { describe, expect, it } from "vitest";
import { fields } from "@/scripts/timetable/download";
import { packTrips } from "@/scripts/timetable/pack";
import { mergeRuns } from "@/scripts/timetable/paths";
import { simplify } from "@/scripts/timetable/shapes";
import { newStation, placeStops } from "@/scripts/timetable/subway";
import { calm, readSign, stationOf, stopName } from "@/scripts/timetable/words";

describe("the words in the timetable", () => {
  it("reads where a trip goes", () => {
    expect(readSign("West - 63A Ossington towards Cedarvale Stn via King")).toEqual({
      way: "Westbound",
      towards: "Cedarvale Station",
    });
    expect(readSign("South - 337S Islington Short Turn").towards).toBe("");
  });

  it("calms names in capitals and leaves the others", () => {
    expect(calm("DONLANDS STATION AT BUS BAY 1")).toBe("Donlands Station at Bus Bay 1");
    expect(calm("Gerrard St East  at Main St")).toBe("Gerrard St East at Main St");
  });

  it("names stops and stations", () => {
    expect(stopName("Yonge St at King St West - King Station")).toBe("Yonge St at King St West");
    expect(stationOf("Yonge Station - Eastbound Platform")).toBe("Bloor-Yonge");
    expect(stationOf("York University - Northbound Platform")).toBe("York University");
  });

  it("keeps commas inside quotes", () => {
    expect(fields('1,"Bay St, ""north""",,4')).toEqual(["1", 'Bay St, "north"', "", "4"]);
  });
});

describe("mergeRuns", () => {
  it("puts a branch before the stop where it joins, and at the end when it leaves", () => {
    const merged = mergeRuns([
      { stops: ["a", "b", "c", "d"], minutes: [0, 2, 4, 6] },
      { stops: ["x", "b", "c", "y"], minutes: [0, 5, 7, 8] },
    ]);
    expect(merged.stopIds).toEqual(["a", "x", "b", "c", "d", "y"]);
    // x is 5 minutes before b, so 3 before a.
    expect(merged.minutes).toEqual([3, 0, 5, 7, 9, 8]);
  });
});

it("drops only the points a line can do without", () => {
  const corner: [number, number] = [-79.39, 43.66];
  expect(simplify([[-79.4, 43.65], [-79.395, 43.655], corner, [-79.38, 43.66]])).toEqual([
    [-79.4, 43.65],
    corner,
    [-79.38, 43.66],
  ]);
});

it("puts stops at the station they're named for, or right outside", () => {
  const stations = [newStation("Finch West"), newStation("Kennedy")];
  stations[0]?.points.push([-79.49, 43.764]);
  stations[1]?.points.push([-79.264, 43.732]);
  const stop = (name: string, lon: number, lat: number) => ({
    id: name,
    feedId: name,
    name,
    lon,
    lat,
    routeIds: [],
    stationId: null as string | null,
  });
  const stops = [
    stop("Keele St at Finch Ave West", -79.4905, 43.7645),
    stop("Eglinton Ave East at Kennedy Station", -79.267, 43.732),
    stop("Kennedy Rd at Eglinton Ave East", -79.268, 43.732),
  ];
  placeStops(stops, stations);
  expect(stops.map(({ stationId }) => stationId)).toEqual(["finch-west", "kennedy", null]);
  expect(stations[1]?.stopIds).toEqual(["Eglinton Ave East at Kennedy Station"]);
});

it("packs trips by route, soonest first", () => {
  const pattern = { stops: ["a", "b"], seconds: [0, 60] };
  const trip = { routeId: "7", directionId: 0 as const, towards: "Steeles", pattern };
  const dates = new Set(["2026-12-28"]);
  const packed = packTrips([
    { ...trip, id: "2", start: 200, dates },
    { ...trip, id: "1", start: 100, dates },
    { ...trip, id: "3", start: 50, dates, directionId: 1 },
  ]);
  expect(packed.trips.id).toEqual([1, 2, 3]);
  expect(packed.groups).toEqual([
    { key: "7 0", from: 0 },
    { key: "7 1", from: 2 },
  ]);
  expect(packed.patterns).toEqual({ length: [2], stop: [0, 1], seconds: [0, 60] });
  expect(packed.running).toEqual([{ "2026-12-28": [0] }]);
});
