import { describe, expect, test } from "vitest";
import type { Entity, StopTime } from "@/lib/feeds/gtfs";
import { arrivalsAt, readPredictions } from "@/lib/feeds/predictions";
import type { Vehicle } from "@/lib/types";

const now = Date.parse("2026-12-28T21:00:00Z");
const inMinutes = (minutes: number) => now / 1000 + minutes * 60;
const routes = new Map([
  ["504", { mode: "streetcar" as const, name: "King" }],
  ["1", { mode: "subway" as const, name: "Yonge-University" }],
]);
const lookup = {
  stop: (id: string) => ({ f1: "101", f2: "102", f3: "103" })[id] ?? null,
  trip: (id: string) =>
    id === "known"
      ? {
          routeId: "504",
          directionId: 0 as const,
          towards: "Broadview Station",
          lastStopId: "103",
        }
      : null,
  guess: () => null,
};
const call = (stopId: string, minutes: number, more: StopTime = {}): StopTime => ({
  stopId,
  arrival: { time: inMinutes(minutes) },
  ...more,
});
const update = (tripId: string, stops: StopTime[], more = {}): Entity => ({
  id: tripId,
  tripUpdate: {
    trip: { tripId, routeId: "504", ...more },
    vehicle: { id: "4507" },
    stopTimeUpdate: stops,
  },
});

describe("reading predictions", () => {
  test("uses the numbers on the poles, and leaves out the last stop", () => {
    const [trip] = readPredictions(
      [update("known", [call("f1", 1), call("f2", 3), call("f3", 5)])],
      routes,
      lookup,
    );
    expect(trip).toMatchObject({ towards: "Broadview Station", directionId: 0, mode: "streetcar" });
    expect(trip?.stops.map(({ stopId }) => stopId)).toEqual(["101", "102"]);
  });

  test("skips stops that are missed, unknown or without a time", () => {
    const [trip] = readPredictions(
      [
        update("known", [
          call("f1", 1, { scheduleRelationship: 1 }),
          call("f1", 1, { scheduleRelationship: 2 }),
          call("lost", 2),
          { stopId: "f2" },
          { stopId: "f2", departure: { time: inMinutes(4) } },
        ]),
      ],
      routes,
      lookup,
    );
    expect(trip?.stops).toEqual([{ stopId: "102", at: now + 240_000 }]);
  });

  test("leaves out cancelled trips and the subway", () => {
    const entities = [
      update("known", [call("f1", 1)], { scheduleRelationship: 3 }),
      update("known", [call("f1", 1)], { routeId: "1" }),
    ];
    expect(readPredictions(entities, routes, lookup)).toEqual([]);
  });

  test("a trip that isn't in the timetable still counts, by the name of its route", () => {
    const [trip] = readPredictions([update("extra", [call("f1", 1)])], routes, lookup);
    expect(trip).toMatchObject({ towards: "King", directionId: null });
  });

  test("places a trip with a new id by the stops it still has to make", () => {
    const guess = (routeId: string, stopIds: string[], first?: number) =>
      stopIds.join() === "102,103" && first === 2
        ? { routeId, directionId: 1 as const, towards: "Dundas West Station", lastStopId: "103" }
        : null;
    const stops = [call("f2", 1, { stopSequence: 2 }), call("f3", 3, { stopSequence: 3 })];
    const [trip] = readPredictions([update("new", stops)], routes, { ...lookup, guess });
    expect(trip).toMatchObject({ towards: "Dundas West Station", directionId: 1 });
    expect(trip?.stops).toEqual([{ stopId: "102", at: now + 60_000 }]);
  });
});

describe("arrivals at a stop", () => {
  const predictions = readPredictions(
    [
      update("known", [call("f1", 12), call("f2", 20)]),
      update("extra", [call("f1", 4)]),
      update("gone", [call("f1", -1)]),
      update("far", [call("f1", 91)]),
    ],
    routes,
    lookup,
  );
  const vehicle = { id: "4507", tripId: "known", crowding: "few", lateness: 120 } as Vehicle;

  test("come soonest first, without the past or the far future", () => {
    const arrivals = arrivalsAt("101", predictions, [], now);
    expect(arrivals.map(({ tripId }) => tripId)).toEqual(["extra", "known"]);
    expect(arrivals[0]?.at).toBe("2026-12-28T21:04:00.000Z");
  });

  test("say how full and how late only when the vehicle is on that trip", () => {
    const [before, on] = arrivalsAt("101", predictions, [vehicle], now);
    expect(before).toMatchObject({ vehicleId: "4507", crowding: null, lateness: null });
    expect(on).toMatchObject({ crowding: "few", lateness: 120 });
  });
});
