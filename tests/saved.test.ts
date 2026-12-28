import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  changePlace,
  keepPlace,
  MOST_SAVED,
  parsePlaces,
  readSaved,
  type SavedPlace,
} from "@/lib/client/saved";

const king: SavedPlace = { kind: "stop", id: "1234", name: "King St W at Spadina Ave" };
const union: SavedPlace = { kind: "station", id: "union", name: "Union Station" };
const spadina: SavedPlace = { kind: "route", id: "510", name: "510 Spadina" };

describe("saved places", () => {
  it("adds a place, then takes it away", () => {
    const both = changePlace([king], union, true);
    expect(both).toEqual([king, union]);
    expect(changePlace(both, king, false)).toEqual([union]);
  });

  it("tells a stop from a route with the same number", () => {
    expect(changePlace([king], { kind: "route", id: "1234", name: "1234" }, true)).toHaveLength(2);
  });

  it("stops at the most it keeps, but can still remove", () => {
    const full = Array.from({ length: MOST_SAVED }, (_, n) => ({ ...king, id: String(n) }));
    expect(changePlace(full, union, true)).toBe(full);
    expect(changePlace(full, { ...king, id: "3" }, false)).toHaveLength(MOST_SAVED - 1);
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

describe("saved places in two tabs", () => {
  const KEY = "trip-saved";
  const store = new Map<string, string>();
  const otherTab = (...places: SavedPlace[]) => store.set(KEY, JSON.stringify(places));
  const stored = () => parsePlaces(store.get(KEY) ?? null);

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  // Nothing listens for other tabs in these tests, as on a screen without saved places.
  it("saves on top of what another tab saved", () => {
    keepPlace(king, true);
    otherTab(king, union);
    keepPlace(spadina, true);
    expect(stored()).toEqual([king, union, spadina]);
  });

  it("removes one place and leaves what another tab saved", () => {
    keepPlace(king, true);
    otherTab(king, union);
    keepPlace(king, false);
    expect(stored()).toEqual([union]);
  });

  it("doesn't bring back what another tab removed", () => {
    keepPlace(king, true);
    otherTab();
    keepPlace(union, true);
    expect(stored()).toEqual([union]);
  });

  it("keeps a place that both tabs save, once", () => {
    otherTab(king);
    keepPlace(king, true);
    expect(stored()).toEqual([king]);
  });

  it("gives the same list until it changes, so the screen doesn't draw again for nothing", () => {
    otherTab(king);
    expect(readSaved()).toBe(readSaved());
  });

  it("keeps places until the page closes when the browser blocks storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
    });
    keepPlace(king, true);
    keepPlace(union, true);
    expect(readSaved()).toEqual([king, union]);
  });
});
