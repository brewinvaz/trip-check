import { describe, expect, it } from "vitest";
import { type CityClosure, readRoads, reasonOf, workingUntil } from "@/lib/feeds/roads";
import { atToronto } from "@/lib/time";

/** A Monday. */
const at = (hour: number, date = "2026-12-28") => atToronto(date, hour * 60).getTime();

const closure: CityClosure = {
  id: "1",
  road: "Queen St W",
  atRoad: "Yonge St",
  description: "Toronto-TMC: Station work. Use other roads.",
  type: "CONSTRUCTION",
  currImpact: "High",
  maxImpact: "High",
  expired: 0,
  startTime: String(at(0, "2026-12-01")),
  endTime: String(at(20, "2026-12-30")),
  geoPolyline: "[-79.379,43.652],[-79.378,43.653]",
  scheduleEveryday: "00:00-23:59",
};

describe("readRoads", () => {
  it("says where, why and until when", () => {
    expect(readRoads([closure], at(12))).toEqual([
      {
        id: "1",
        road: "Queen St West",
        place: "at Yonge St",
        reason: "Station work",
        endsAt: new Date(at(20, "2026-12-30")).toISOString(),
        shape: [
          [-79.379, 43.652],
          [-79.378, 43.653],
        ],
      },
    ]);
  });

  it("names both ends, but not the code of a lane", () => {
    const place = (ends: Partial<CityClosure>) =>
      readRoads([{ ...closure, atRoad: null, ...ends }], at(12))[0]?.place;
    expect(place({ fromRoad: "Huron St", toRoad: "St George St" })).toBe(
      "between Huron St and St George St",
    );
    expect(place({ fromRoad: "Dixon Rd", toRoad: "Dixon Rd" })).toBe("at Dixon Rd");
    expect(place({ fromRoad: "Ln E Pape S Danforth", toRoad: "Pape Ave" })).toBe("at Pape Ave");
    expect(place({})).toBeNull();
  });

  it("leaves out what is small, over, or not on yet", () => {
    const shown = (change: Partial<CityClosure>, now = at(12)) =>
      readRoads([{ ...closure, ...change }], now).length;
    expect(shown({ currImpact: "Low" })).toBe(0);
    expect(shown({ currImpact: "Low", type: "ROAD_CLOSED" })).toBe(1);
    expect(shown({}, at(21, "2026-12-30"))).toBe(0);
    expect(shown({ startTime: String(at(13)) })).toBe(0);
    expect(shown({ expired: 1 })).toBe(0);
    expect(shown({ geoPolyline: null })).toBe(0);
  });

  it("ends with the day's work when that comes first", () => {
    const [road] = readRoads([{ ...closure, scheduleEveryday: "09:00-16:00" }], at(12));
    expect(road?.endsAt).toBe(new Date(at(16)).toISOString());
  });

  it("has no end when the City doesn't know it", () => {
    expect(readRoads([{ ...closure, endTime: null }], at(12))[0]?.endsAt).toBeNull();
  });
});

describe("workingUntil", () => {
  const days = { scheduleMonday: "21:00-05:00" };

  it("goes past midnight with the night before", () => {
    expect(workingUntil(days, at(12)).on).toBe(false);
    expect(workingUntil(days, at(22))).toEqual({ on: true, until: at(5, "2026-12-29") });
    expect(workingUntil(days, at(4, "2026-12-29")).on).toBe(true);
    expect(workingUntil(days, at(4)).on).toBe(false);
  });

  it("knows whole days, and work without hours", () => {
    expect(workingUntil({ scheduleEveryday: "07:00-07:00" }, at(3))).toEqual({ on: true });
    expect(workingUntil({}, at(3))).toEqual({ on: true });
  });
});

it("keeps a reason short", () => {
  expect(reasonOf("Toronto-TMC: CREW REMOVING OLD POLES.")).toBe("Crew removing old poles");
  expect(reasonOf("Toronto-TMC: Spadina Ave. northbound lane occupied. More")).toBe(
    "Spadina Ave. northbound lane occupied",
  );
  expect(reasonOf("word ".repeat(60))?.length).toBeLessThanOrEqual(143);
  expect(reasonOf("Toronto-TMC: chamber repair")).toBe("Chamber repair");
  expect(reasonOf("https://www.example.com/project")).toBeNull();
  expect(reasonOf(null)).toBeNull();
});
