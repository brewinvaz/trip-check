import { expect, test } from "vitest";
import { countOnTime, latenessOf } from "@/lib/feeds/lateness";

const now = Date.parse("2026-12-28T21:00:00Z");
const MINUTE = 60_000;
const due = (tripId: string, stopId: string) =>
  tripId === "known" && stopId === "102" ? new Date(now + 2 * MINUTE) : null;
const trip = (tripId: string, ...stops: [string, number][]) => ({
  tripId,
  stops: stops.map(([stopId, minutes]) => ({ stopId, at: now + minutes * MINUTE })),
});

test("compares the next stop with the timetable", () => {
  expect(latenessOf(trip("known", ["101", -1], ["102", 5]), due, now)).toBe(180);
  expect(latenessOf(trip("known", ["102", 0.5]), due, now)).toBe(-90);
});

test("a trip that isn't in the timetable has no lateness", () => {
  expect(latenessOf(trip("extra", ["102", 5]), due, now)).toBeNull();
  expect(latenessOf(trip("known", ["101", -1]), due, now)).toBeNull();
});

test("a difference that can't be true isn't shown", () => {
  expect(latenessOf(trip("known", ["102", 93]), due, now)).toBeNull();
});

test("on time is from 1 minute early to 5 minutes late", () => {
  expect(countOnTime([-61, -60, 0, 300, 301, 600, 601, null])).toEqual({
    measured: 7,
    early: 1,
    onTime: 3,
    late: 2,
    veryLate: 1,
  });
  expect(countOnTime([])).toMatchObject({ measured: 0, onTime: 0 });
});
