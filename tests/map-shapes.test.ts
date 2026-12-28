import { describe, expect, it } from "vitest";
import { toneOf } from "@/lib/map/colors";
import { type Look, type Runner, runnerShape } from "@/lib/map/shapes";
import type { Vehicle } from "@/lib/types";

const streetcar: Vehicle = {
  id: "4501",
  routeId: "504",
  mode: "streetcar",
  lat: 43.65,
  lon: -79.4,
  bearing: 72.4,
  tripId: "1",
  directionId: 0,
  crowding: "few",
  lateness: 120,
  speed: null,
  reportedAt: "2026-12-28T21:00:00Z",
};
const plain: Look = { colourBy: "type", lit: null, chosenId: null };
const draw = (item: Runner, look: Partial<Look> = {}) =>
  runnerShape({ item, at: [item.lon, item.lat], bearing: item.bearing ?? 0 }, { ...plain, ...look })
    .properties;

describe("a vehicle's colour", () => {
  it.each([
    [-61, "early"],
    [-60, "good"],
    [300, "good"],
    [301, "late"],
    [601, "bad"],
    [null, "unsure"],
  ])("by lateness, %s seconds is %s", (lateness, tone) => {
    expect(toneOf({ ...streetcar, lateness }, "late")).toBe(tone);
  });

  it("by how full it is, and says when that isn't known", () => {
    expect(toneOf(streetcar, "full")).toBe("late");
    expect(toneOf({ ...streetcar, crowding: null }, "full")).toBe("unsure");
  });
});

describe("a marker", () => {
  it("points only when we know the way it is going", () => {
    expect(draw(streetcar)).toMatchObject({ icon: "car pointing", bearing: 72 });
    expect(draw({ ...streetcar, bearing: null })).toMatchObject({ icon: "car", bearing: 0 });
  });

  it("has a ring when it is a train, whatever the colours show", () => {
    const train: Runner = {
      id: "t",
      lineId: "1",
      mode: "subway",
      directionId: 0,
      lat: 43.6,
      lon: -79.4,
      bearing: 10,
      nextStation: "Finch",
    };
    expect(draw(train, { colourBy: "late" })).toMatchObject({
      icon: "line1 pointing ring",
      train: true,
    });
  });

  it("dims when another route is chosen, and comes to the front when it is chosen", () => {
    expect(draw(streetcar, { lit: new Set(["505"]) })).toMatchObject({ bright: false });
    expect(draw(streetcar, { lit: new Set(["504"]) })).toMatchObject({ bright: true, order: 8 });
    expect(draw(streetcar, { chosenId: "4501" })).toMatchObject({ bright: true, order: 9 });
  });
});
