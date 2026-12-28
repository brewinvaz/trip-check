import { describe, expect, it } from "vitest";
import { cancelledAt, dueSoon, readCancelled, withoutCancelled } from "@/lib/feeds/cancelled";
import type { Entity } from "@/lib/feeds/gtfs";
import type { Direction } from "@/lib/types";

/** 4 pm on Monday, December 28 in Toronto. The feed has had none so far, so these are made up. */
const now = Date.parse("2026-12-28T21:00:00Z");
const later = (minutes: number) => new Date(now + minutes * 60_000);
const routes = new Map([
  ["504", { mode: "streetcar" as const }],
  ["1", { mode: "subway" as const }],
]);
const known = (routeId: string) => ({
  routeId,
  directionId: 0 as Direction,
  towards: "Dundas West Station",
  lastStopId: "103",
});
/** The trip numbers say how many minutes from now each one is due. */
const lookup = {
  trip: (id: string) => (id === "lost" ? null : known(id === "train" ? "1" : "504")),
  due: (id: string, stopId: string) => (stopId === "elsewhere" ? null : later(Number(id))),
};
const trip = (tripId: string, more = {}): Entity => ({
  id: tripId,
  tripUpdate: { trip: { tripId, routeId: "504", scheduleRelationship: 3, ...more } },
});
const read = (...entities: Entity[]) => readCancelled(entities, routes, lookup);
const at = (stopId: string, ...entities: Entity[]) =>
  cancelledAt(stopId, read(...entities), lookup.due, now);

describe("cancelled trips", () => {
  it("are only those the feed calls cancelled, and not deleted, added or running ones", () => {
    const others = [0, 1, 7, undefined].map((scheduleRelationship) =>
      trip("10", { scheduleRelationship }),
    );
    expect(read(...others, trip("20")).map(({ tripId }) => tripId)).toEqual(["20"]);
  });

  it("need a place in the timetable, on the same route", () => {
    expect(read(trip("lost"), trip("train"), trip("10", { routeId: "501" }))).toEqual([]);
  });

  it("take their time from the timetable, soonest first", () => {
    expect(at("101", trip("30"), trip("10"))).toMatchObject([
      { routeId: "504", at: later(10).toISOString(), vehicleId: null },
      { routeId: "504", at: later(30).toISOString() },
    ]);
  });

  it("don't count where nobody gets on, or once they were due", () => {
    expect(at("103", trip("10"))).toEqual([]);
    expect(at("elsewhere", trip("10"))).toEqual([]);
    expect(at("101", trip("-1"))).toEqual([]);
  });

  it("belong to their own day", () => {
    expect(at("101", trip("10", { startDate: "20261228" }))).toHaveLength(1);
    expect(at("101", trip("10", { startDate: "20261229" }))).toEqual([]);
  });

  it("are shown for the hour before they were due", () => {
    const found = at("101", trip("0"), trip("60"), trip("61"));
    expect(dueSoon(found, now).map(({ tripId }) => tripId)).toEqual(["0", "60"]);
  });
});

describe("the timetable", () => {
  it("leaves out a time that is cancelled, and a route with nothing left", () => {
    const times = [later(10), later(20)].map((one) => one.toISOString());
    const scheduled = [
      { routeId: "504", towards: "Dundas West Station", times },
      { routeId: "501", towards: "Neville Park", times: times.slice(0, 1) },
    ];
    const cancelled = at("101", trip("10"));
    expect(withoutCancelled(scheduled, cancelled)).toEqual([
      { ...scheduled[0], times: times.slice(1) },
      scheduled[1],
    ]);
    expect(withoutCancelled(scheduled.slice(0, 1), at("101", trip("10"), trip("20")))).toEqual([]);
  });
});
