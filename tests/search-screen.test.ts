import { describe, expect, it } from "vitest";
import { moveTo, resultsOf } from "@/components/search/results";
import { addRecent } from "@/lib/client/recent";
import type { SearchAnswer } from "@/lib/types";

const answer: SearchAnswer = {
  routes: [{ id: "504", name: "King", mode: "streetcar", color: "", textColor: "", tags: [] }],
  stations: [{ id: "king", name: "King", lineIds: ["1"] }],
  stops: [
    { id: "12", name: "King at Bay", lat: 0, lon: 0, routeIds: ["504", "19"], stationId: null },
  ],
};

describe("search results", () => {
  it("lists routes, stations, then stops, with each route's colour", () => {
    const results = resultsOf(answer, { "504": "streetcar", "19": "bus" });
    expect(results.map(({ href }) => href)).toEqual(["/routes/504", "/stations/king", "/stops/12"]);
    expect(results[0]?.detail).toBeNull();
    expect(results[2]?.routes.map(({ mode }) => mode)).toEqual(["streetcar", "bus"]);
  });

  it("tells a night route from the day one with the same name", () => {
    const [king] = answer.routes;
    const night = king && { ...king, id: "304", tags: ["night" as const] };
    const [result] = resultsOf({ routes: night ? [night] : [], stations: [], stops: [] }, {});
    expect(result?.detail).toBe("Night streetcar");
  });

  it("moves through the list and back to the box", () => {
    expect(moveTo("ArrowDown", -1, 3)).toBe(0);
    expect(moveTo("ArrowDown", 2, 3)).toBe(-1);
    expect(moveTo("ArrowUp", -1, 3)).toBe(2);
    expect(moveTo("ArrowDown", -1, 0)).toBe(-1);
  });
});

describe("recent searches", () => {
  it("keeps five, newest first, each once", () => {
    expect(addRecent(["King", "72"], " king ")).toEqual(["king", "72"]);
    expect(addRecent(["1", "2", "3", "4", "5"], "6")).toEqual(["6", "1", "2", "3", "4"]);
    expect(addRecent(["1"], "  ")).toEqual(["1"]);
  });
});
