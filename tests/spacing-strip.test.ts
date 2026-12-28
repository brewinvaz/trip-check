import { describe, expect, it } from "vitest";
import { sentencesOf, streetsOf, stripOf } from "@/components/route/spacing";
import type { Spacing } from "@/lib/types";

const spacing = (over: Partial<Spacing>): Spacing => ({
  directionId: 0,
  vehicles: [
    { id: "a", at: 0.1, stopId: "1" },
    { id: "b", at: 0.6, stopId: "2" },
    { id: "c", at: 0.61, stopId: "2" },
  ],
  gaps: [],
  bunches: [],
  ...over,
});
const stops = { "1": { name: "Dundas West Station" }, "2": { name: "King St W at Bathurst St" } };

it("splits a stop's name into its two streets", () => {
  expect(streetsOf("King St W at Bathurst St")).toEqual({
    street: "King St W",
    cross: "Bathurst St",
  });
  const station = { street: null, cross: "Broadview Station" };
  expect(streetsOf("Broadview Station")).toEqual(station);
  expect(streetsOf("Broadview Station at Bay 7")).toEqual(station);
});

describe("the spacing strip", () => {
  it("runs a gap from the vehicle behind up to the one that left it", () => {
    const strip = stripOf(
      spacing({ gaps: [{ afterVehicleId: "b", stopId: "2", minutes: 19, usual: null }] }),
    );
    expect(strip.gaps).toEqual([{ id: "gap-b", from: 0.1, to: 0.6 }]);
    expect(strip.labels).toEqual([{ id: "gap-b", at: 0.35, text: "19 min gap" }]);
  });

  it("runs a gap from the first stop when nothing follows", () => {
    const strip = stripOf(
      spacing({ gaps: [{ afterVehicleId: "a", stopId: "1", minutes: 20, usual: null }] }),
    );
    expect(strip.gaps[0]?.from).toBe(0);
  });

  it("draws close vehicles a little apart, in order and on the strip", () => {
    const vehicles = ["a", "b", "c", "d"].map((id) => ({ id, at: 1, stopId: "2" }));
    const { dots } = stripOf(spacing({ vehicles }));
    const places = dots.map(({ at }) => at);
    expect(places.at(-1)).toBe(1);
    expect(places.every((at, n) => n === 0 || at - (places[n - 1] ?? 0) > 0.04)).toBe(true);
  });

  it("leaves out a label that would cover another, and keeps the longest gap", () => {
    const strip = stripOf(
      spacing({
        gaps: [{ afterVehicleId: "b", stopId: "2", minutes: 19, usual: null }],
        bunches: [{ vehicleIds: ["b", "c"], stopId: "2" }],
        vehicles: [
          { id: "a", at: 0.4, stopId: "1" },
          { id: "b", at: 0.6, stopId: "2" },
          { id: "c", at: 0.61, stopId: "2" },
        ],
      }),
    );
    expect(strip.labels.map(({ text }) => text)).toEqual(["19 min gap"]);
    expect(strip.bunches).toHaveLength(1);
  });
});

describe("the words under the strip", () => {
  it("says where the waits and the bunches are, longest wait first", () => {
    const answer = spacing({
      gaps: [
        { afterVehicleId: "a", stopId: "1", minutes: 16, usual: null },
        { afterVehicleId: "b", stopId: "2", minutes: 19, usual: 5 },
      ],
      bunches: [{ vehicleIds: ["b", "c"], stopId: "2" }],
    });
    expect(sentencesOf(answer, "streetcar", stops).map(({ text }) => text)).toEqual([
      "There is a 19 minute wait behind the streetcar near Bathurst St. Usually every 5.",
      "There is a 16 minute wait behind the streetcar near Dundas West Station.",
      "Two streetcars are close together near Bathurst St.",
    ]);
  });

  it("says nothing when predictions aren't live", () => {
    expect(sentencesOf(spacing({ gaps: null, bunches: null }), "bus", stops)).toEqual([]);
  });
});
