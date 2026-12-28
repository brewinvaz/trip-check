import { describe, expect, it } from "vitest";
import { bikeShare } from "@/components/places/dock-ring";
import { docksNear } from "@/lib/server/docks";
import type { Dock } from "@/lib/types";

const at = { lat: 43.6455, lon: -79.3951 };
const dock = (id: string, north: number, east = 0): Dock => ({
  id,
  name: id,
  lat: at.lat + north / 110_570,
  lon: at.lon + east / 80_480,
  bikes: 3,
  docks: 9,
});

describe("bike docks near a stop", () => {
  it("gives the three closest within 300 m", () => {
    const all = [
      dock("far", 320),
      dock("d", 250),
      dock("a", 10),
      dock("c", 0, -200),
      dock("b", 90),
    ];
    expect(docksNear(all, at).map(({ id, metres }) => [id, metres])).toEqual([
      ["a", 10],
      ["b", 90],
      ["c", 200],
    ]);
  });

  it("fills the ring by the share of bikes, even with no room at all", () => {
    expect(bikeShare({ bikes: 3, docks: 9 })).toBe(0.25);
    expect(bikeShare({ bikes: 0, docks: 0 })).toBe(0);
  });
});
