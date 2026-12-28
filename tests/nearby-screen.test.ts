import { describe, expect, it } from "vitest";
import { nearResults, walkMinutes, whyNoLocation } from "@/components/places/nearby";
import type { Stop } from "@/lib/types";

const stop = (id: string, stationId: string | null = null): Stop => ({
  id,
  name: `Stop ${id}`,
  lat: 0,
  lon: 0,
  routeIds: ["504"],
  stationId,
});

describe("places near someone", () => {
  it("lists the closest first, with a station's own stops left to the station", () => {
    const near = nearResults(
      {
        stations: [{ station: { id: "union", name: "Union", lineIds: ["1"] }, metres: 200 }],
        stops: [
          { stop: stop("1"), metres: 90 },
          { stop: stop("2", "union"), metres: 150 },
          { stop: stop("3", "king"), metres: 400 },
        ],
      },
      { "504": "streetcar" },
    );
    expect(near.map(({ id }) => id)).toEqual(["1", "union", "3"]);
    expect(near[0]?.routes).toEqual([{ id: "504", mode: "streetcar" }]);
  });

  it("turns metres into minutes on foot", () => {
    expect(walkMinutes(10)).toBe(1);
    expect(walkMinutes(320)).toBe(5);
  });

  it("says what to do when there is no location", () => {
    for (const code of [1, 2, 3]) expect(whyNoLocation(code)).toMatch(/search for a stop/);
  });
});
