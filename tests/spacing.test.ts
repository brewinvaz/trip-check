import { describe, expect, test } from "vitest";
import { isGap, type SpacedTrip, spacingOf, steadyGap } from "@/lib/feeds/spacing";

const now = Date.parse("2026-12-28T21:00:00Z");
const stopIds = ["a", "b", "c", "d", "e"];
const path = { directionId: 0 as const, stopIds, minutes: [0, 10, 20, 30, 40] };

/** A trip that is due at its next stop in some minutes, and at the ones after it by the timetable. */
function trip(vehicleId: string | null, next: string, minutes: number): SpacedTrip {
  const from = stopIds.indexOf(next);
  return {
    vehicleId,
    stops: stopIds.slice(from).map((stopId, i) => ({
      stopId,
      at: now + (minutes + i * 10) * 60_000,
    })),
  };
}

describe("where vehicles are", () => {
  test("in order from the first stop to the last", () => {
    const { vehicles } = spacingOf(path, [trip("far", "d", 5), trip("near", "b", 0)], now);
    expect(vehicles).toEqual([
      { id: "near", at: 0.25, stopId: "b" },
      { id: "far", at: 0.625, stopId: "d" },
    ]);
  });

  test("a late one stays between the stop before and its next one", () => {
    const { vehicles } = spacingOf(path, [trip("late", "c", 14)], now);
    expect(vehicles[0]?.at).toBe(0.25);
  });

  test("leaves out trips that haven't started, and stops that are behind", () => {
    const passed = trip("one", "b", -5);
    const { vehicles } = spacingOf(path, [trip(null, "a", 5), passed], now);
    expect(vehicles).toEqual([{ id: "one", at: 0.375, stopId: "c" }]);
  });
});

describe("bunches", () => {
  test("two vehicles within 2 minutes at the next stop they share", () => {
    const { bunches } = spacingOf(path, [trip("one", "c", 1), trip("two", "c", 3)], now);
    expect(bunches).toEqual([{ vehicleIds: ["two", "one"], stopId: "c" }]);
  });

  test("more than 2 minutes apart isn't a bunch", () => {
    const { bunches } = spacingOf(path, [trip("one", "c", 1), trip("two", "c", 3.1)], now);
    expect(bunches).toEqual([]);
  });

  test("three in a row are one bunch", () => {
    const trips = [trip("one", "c", 0), trip("two", "c", 2), trip("three", "c", 4)];
    expect(spacingOf(path, trips, now).bunches).toEqual([
      { vehicleIds: ["three", "two", "one"], stopId: "c" },
    ]);
  });

  test("the one behind counts at the stop ahead of both", () => {
    const stops = [
      { stopId: "c", at: now },
      { stopId: "d", at: now + 3 * 60_000 },
    ];
    const trips = [trip("ahead", "d", 1), { vehicleId: "behind", stops }];
    expect(spacingOf(path, trips, now).bunches).toEqual([
      { vehicleIds: ["behind", "ahead"], stopId: "d" },
    ]);
  });

  test("two that meet much later aren't together yet", () => {
    const branch: SpacedTrip = { vehicleId: "x", stops: [{ stopId: "e", at: now + 25 * 60_000 }] };
    const { bunches } = spacingOf(path, [trip("one", "c", 5), branch], now);
    expect(bunches).toEqual([]);
  });
});

describe("gaps", () => {
  test("lists a wait of 15 minutes or more behind a vehicle, at its next stop", () => {
    const { gaps } = spacingOf(path, [trip("one", "c", 1), trip("two", "b", 8)], now);
    expect(gaps).toEqual([{ afterVehicleId: "one", stopId: "c", minutes: 17 }]);
  });

  test("a trip that hasn't started yet ends the wait too", () => {
    const { gaps } = spacingOf(path, [trip("one", "b", 1), trip(null, "a", 2)], now);
    expect(gaps).toEqual([]);
  });

  test("nobody coming behind isn't a gap, because we don't know", () => {
    expect(spacingOf(path, [trip("one", "c", 1)], now).gaps).toEqual([]);
  });

  test("counts only when it is over twice the usual wait", () => {
    expect(isGap({ minutes: 17 }, 8)).toBe(true);
    expect(isGap({ minutes: 16 }, 8)).toBe(false);
    expect(isGap({ minutes: 14 }, 5)).toBe(false);
    expect(isGap({ minutes: 40 }, null)).toBe(false);
  });

  test("the usual wait is said only when most waits are close to it", () => {
    expect(steadyGap([5, 5, 6, 4, 5, 5])).toBe(5);
    expect(steadyGap([10, 10, 10, 10, 25])).toBe(10);
    expect(steadyGap([2, 9, 2, 9, 2, 9])).toBeNull();
    expect(steadyGap([16, 16, 16, 11, 12, 12, 12])).toBeNull();
    expect(steadyGap([])).toBeNull();
  });
});
