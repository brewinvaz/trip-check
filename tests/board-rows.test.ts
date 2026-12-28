import { describe, expect, it } from "vitest";
import { stationRows, stopRows } from "@/components/board/rows";
import type { Arrival, StationAnswer, StopAnswer, TrainTimes } from "@/lib/types";

const now = Date.parse("2026-12-28T17:00:00Z");
const inMinutes = (n: number) => new Date(now + n * 60_000).toISOString();
const live = { state: "live", updatedAt: null } as const;
const arrival = (towards: string, minutes: number): Arrival => ({
  routeId: "504",
  mode: "streetcar",
  towards,
  directionId: 0,
  tripId: `${towards}${minutes}`,
  vehicleId: null,
  at: inMinutes(minutes),
  crowding: null,
  lateness: null,
});

describe("departure board", () => {
  it("shows a row for each place a route goes to, then what is only scheduled", () => {
    const answer: StopAnswer = {
      stop: { id: "1", name: "", lat: 0, lon: 0, routeIds: ["504", "304"], stationId: null },
      routes: [],
      feed: live,
      arrivals: [arrival("Broadview", 3), arrival("Distillery", 6), arrival("Broadview", 12)],
      scheduled: [
        { routeId: "304", towards: "Dundas West", times: [inMinutes(-5), inMinutes(600)] },
      ],
    };
    const rows = stopRows(answer, now);
    expect(rows.map(({ towards, minutes }) => [towards, minutes])).toEqual([
      ["Broadview", [3, 12]],
      ["Distillery", [6]],
      ["Dundas West", []],
    ]);
    expect(rows[2]?.scheduled).toBe("10:00 pm");
  });

  it("never shows a train time that isn't live, or a platform where trains end", () => {
    const trains = (towards: string, minutes: number[], state: "live" | "stale"): TrainTimes => ({
      platform: { code: towards, lineId: "1", directionId: 0, towards, stepFree: null },
      feed: { state, updatedAt: null },
      minutes,
    });
    const station = { id: "finch", name: "Finch", lat: 0, lon: 0 };
    const answer: StationAnswer = {
      station: { ...station, lineIds: ["1"], platforms: [], stopIds: [] },
      lines: [],
      routes: [],
      stops: [],
      trains: [trains("Finch", [1], "live"), trains("Vaughan", [2], "stale")],
    };
    expect(stationRows(answer)).toMatchObject([
      { towards: "Vaughan", minutes: [], note: "No live times" },
    ]);
  });
});
