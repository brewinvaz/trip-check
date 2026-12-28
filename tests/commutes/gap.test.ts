import { describe, expect, it } from "vitest";
import { gapText, joins, type Spot } from "@/lib/commutes/gap";

const spot = (id: string, lat: number, stationId: string | null = null): Spot => ({
  id,
  name: id,
  at: [lat, -79.38],
  stationId,
});
const union = spot("union", 43.6453, "union");
const davisville = spot("davisville", 43.6978, "davisville");

describe("whether two rides join", () => {
  it("does at the same stop or station, and at a stop of that station", () => {
    expect(joins(union, union)).toBe(true);
    expect(joins(union, spot("15001", 43.6512, "union"))).toBe(true);
  });
  it("does across a street, and a short walk away", () => {
    expect(joins(spot("a", 43.65), spot("b", 43.6502))).toBe(true);
    expect(joins(spot("a", 43.65), spot("b", 43.6543))).toBe(true);
  });
  it("doesn't between two stations, or farther than 500 m", () => {
    expect(joins(davisville, union)).toBe(false);
    expect(joins(spot("a", 43.65), spot("b", 43.6547))).toBe(false);
  });
  it("doesn't claim a gap when a place isn't known", () => {
    expect(joins(davisville, { id: "x", name: "x" })).toBe(true);
  });
  it("names both places", () => {
    expect(gapText(davisville, union)).toMatch(
      /^This ride starts at union, but the one before ends at davisville\./,
    );
  });
});
