import { describe, expect, it } from "vitest";
import { hitOf, isActive, touches } from "@/lib/commutes/hits";
import type { Alert } from "@/lib/types";
import { alert, closure, detour, now, planned, streetcar, train } from "./fixtures";

const toUnion = planned(train("1", "eglinton", "union"));
const bypass = (stationIds: string[], direction: string | null = null, routeIds = ["1"]) =>
  alert({ kind: "bypass", stationIds, direction, routeIds });
const delay = (change: Partial<Alert>) => alert({ kind: "delay", ...change });

describe("whether an alert has started and not ended", () => {
  it("is open on the side that has no time", () => {
    expect(isActive({ startsAt: null, endsAt: null }, now)).toBe(true);
    expect(isActive({ startsAt: "2026-12-28T13:00:00Z", endsAt: null }, now)).toBe(true);
    expect(isActive({ startsAt: "2026-12-28T13:00:01Z", endsAt: null }, now)).toBe(false);
    expect(isActive({ startsAt: null, endsAt: "2026-12-28T13:00:00Z" }, now)).toBe(false);
  });
});

describe("a closure on the subway", () => {
  it("hits a ride along part of it", () => {
    expect(hitOf(closure, toUnion)).toBe("disrupted");
    expect(hitOf(closure, planned(train("1", "union", "eglinton")))).toBe("disrupted");
  });

  it("doesn't hit a ride that ends before it, or that only meets it at one station", () => {
    expect(hitOf(closure, planned(train("1", "finch", "eglinton")))).toBeNull();
    expect(hitOf(closure, planned(train("1", "finch", "st-clair")))).toBeNull();
    expect(hitOf(closure, planned(train("1", "bloor-yonge", "union")))).toBeNull();
  });

  it("doesn't hit another line, and hits all of its own when it names no place", () => {
    expect(hitOf(closure, planned(train("2", "pape", "bloor-yonge")))).toBeNull();
    expect(hitOf(alert({}), toUnion)).toBe("disrupted");
  });

  it("hits at one station when that is all it names", () => {
    expect(hitOf(alert({ stationIds: ["king"] }), toUnion)).toBe("disrupted");
  });
});

describe("trains that skip a station", () => {
  it("matter where a ride starts or ends, and not on the way", () => {
    expect(hitOf(bypass(["eglinton"]), toUnion)).toBe("disrupted");
    expect(hitOf(bypass(["union"]), toUnion)).toBe("disrupted");
    expect(hitOf(bypass(["king"]), toUnion)).toBeNull();
  });

  it("matter only for the way the ride goes", () => {
    for (const station of ["eglinton", "union"]) {
      expect(hitOf(bypass([station], "Southbound"), toUnion)).toBe("disrupted");
      expect(hitOf(bypass([station], "Northbound"), toUnion)).toBeNull();
    }
  });
});

describe("directions", () => {
  it("follow Line 1 around the bend at Union", () => {
    const around = planned(train("1", "king", "osgoode"));
    const on = (stationIds: string[], direction: string) =>
      hitOf(delay({ stationIds, direction }), around);
    expect(on(["st-andrew", "osgoode"], "Northbound to Vaughan")).toBe("slower");
    expect(on(["king", "union"], "Northbound to Finch")).toBeNull();
    expect(on(["union", "st-andrew"], "Southbound from Vaughan")).toBeNull();
  });

  it("go by the order of the stations when a closure is on both sides of Union", () => {
    const oneWay = alert({ stationIds: ["st-andrew", "union", "king"], direction: "Northbound" });
    expect(hitOf(oneWay, planned(train("1", "osgoode", "king")))).toBe("disrupted");
    expect(hitOf(oneWay, planned(train("1", "king", "osgoode")))).toBeNull();
    const bothWays = { ...oneWay, direction: null };
    expect(hitOf(bothWays, planned(train("1", "king", "osgoode")))).toBe("disrupted");
  });

  it("count both ways when the alert names both, or neither", () => {
    const westbound = planned(streetcar());
    const detoured = (direction: string | null) => hitOf(detour(["w2"], direction), westbound);
    expect(detoured("Eastbound")).toBeNull();
    expect(detoured("Eastbound and westbound")).toBe("slower");
    expect(detoured(null)).toBe("slower");
  });
});

describe("a detour", () => {
  it("disrupts a ride only when it misses the first or last stop", () => {
    const ride = planned(streetcar("w1", "w3"));
    expect(hitOf(detour(["w1"]), ride)).toBe("disrupted");
    expect(hitOf(detour(["w3"]), ride)).toBe("disrupted");
    expect(hitOf(detour(["w2"]), ride)).toBe("slower");
    expect(hitOf(detour([]), ride)).toBe("slower");
    expect(hitOf(detour(["w4"]), ride)).toBeNull();
  });
});

describe("notes", () => {
  const elevator = (stationIds: string[]) =>
    alert({ kind: "access", disruption: false, stationIds, direction: "Northbound" });

  it("never disrupt a ride, and an elevator matters only at its two ends", () => {
    expect(hitOf(elevator(["union"]), toUnion)).toBeNull();
    expect(touches(elevator(["union"]), toUnion)).toBe(true);
    expect(touches(elevator(["king"]), toUnion)).toBe(false);
  });
});
