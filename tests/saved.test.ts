import { describe, expect, it } from "vitest";
import { MOST_SAVED, parsePlaces, type SavedPlace, togglePlace } from "@/lib/client/saved";

const king: SavedPlace = { kind: "stop", id: "1234", name: "King St W at Spadina Ave" };
const union: SavedPlace = { kind: "station", id: "union", name: "Union Station" };

describe("saved places", () => {
  it("adds a place, then takes it away", () => {
    const both = togglePlace([king], union);
    expect(both).toEqual([king, union]);
    expect(togglePlace(both, king)).toEqual([union]);
  });

  it("tells a stop from a route with the same number", () => {
    expect(togglePlace([king], { kind: "route", id: "1234", name: "1234" })).toHaveLength(2);
  });

  it("stops at the most it keeps, but can still remove", () => {
    const full = Array.from({ length: MOST_SAVED }, (_, n) => ({ ...king, id: String(n) }));
    expect(togglePlace(full, union)).toBe(full);
    expect(togglePlace(full, { ...king, id: "3" })).toHaveLength(MOST_SAVED - 1);
  });

  it("ignores anything broken in storage", () => {
    expect(parsePlaces(null)).toEqual([]);
    expect(parsePlaces("{oops")).toEqual([]);
    expect(parsePlaces('{"kind":"stop"}')).toEqual([]);
    expect(parsePlaces(JSON.stringify([king, null, { kind: "boat", id: "1", name: "x" }]))).toEqual(
      [king],
    );
  });
});
