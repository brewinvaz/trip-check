import { describe, expect, it } from "vitest";
import { rideBack, stepsBack, timesBack } from "@/lib/commutes/way-back";
import type { RouteAnswer, Step } from "@/lib/types";
import { king, planned, streetcar, train } from "./fixtures";

/** The 504 with only these stops on the way back. */
const only = (stopIds: string[]): RouteAnswer => ({
  ...king,
  paths: king.paths.map((path) => (path.directionId === 1 ? { ...path, stopIds } : path)),
});

describe("one ride the other way", () => {
  it("swaps the stations on the subway", () => {
    const back = rideBack(train("1", "king", "union"), null);
    expect(back).toMatchObject({ fromId: "union", toId: "king", directionId: 1 });
  });

  it("uses the other direction and the stops across the street", () => {
    const back = rideBack(streetcar("w1", "w3"), king);
    expect(back).toMatchObject({ fromId: "e3", toId: "e1", directionId: 1 });
    expect(planned(back).placeIds).toEqual(["e3", "e2", "e1"]);
  });

  it("leaves a stop empty when none is within 250 metres", () => {
    expect(rideBack(streetcar("w1", "w4"), only(["e4", "e3"]))).toMatchObject({
      fromId: "e4",
      toId: "",
    });
    expect(rideBack(streetcar("w1", "w4"), only(["e2", "e1"]))).toMatchObject({
      fromId: "",
      toId: "e1",
    });
  });

  it("never gets off before getting on", () => {
    expect(rideBack(streetcar("w1", "w4"), only(["e1", "e4"]))).toMatchObject({
      fromId: "e4",
      toId: "",
    });
  });

  it("leaves both empty when a route runs one way only, or is gone", () => {
    const oneWay = { ...king, paths: king.paths.slice(0, 1) };
    for (const route of [oneWay, null]) {
      expect(rideBack(streetcar(), route)).toMatchObject({ fromId: "", toId: "" });
    }
  });
});

describe("the whole trip the other way", () => {
  const walk = (minutes: number, place: string | null): Step => ({ kind: "walk", minutes, place });

  it("reverses rides and walks, and keeps the places at its two ends", () => {
    const steps = [
      walk(3, "Home"),
      streetcar("w1", "w3"),
      walk(2, "King Station"),
      train("1", "king", "union"),
      walk(6, "Office"),
    ];
    expect(stepsBack(steps, new Map([["504", king]]))).toMatchObject([
      walk(6, "Office"),
      { fromId: "union", toId: "king" },
      walk(2, null),
      { fromId: "e3", toId: "e1" },
      walk(3, "Home"),
    ]);
  });
});

describe("the times of the way back", () => {
  const back = (start: string, end: string, days = [1, 7]) =>
    timesBack({ name: "Work", days, start, end });

  it("is 9 hours later after a morning trip", () => {
    expect(back("08:00", "09:00")).toEqual({
      name: "Way home",
      days: [1, 7],
      start: "17:00",
      end: "18:00",
    });
  });

  it("is right after any other", () => {
    expect(back("15:00", "15:45")).toMatchObject({
      name: "Way back",
      start: "15:45",
      end: "16:30",
    });
    expect(back("22:30", "23:45")).toMatchObject({ days: [1, 7], start: "23:45", end: "01:00" });
  });

  it("is on the next day when the trip ends after midnight", () => {
    expect(back("23:30", "00:30")).toMatchObject({ days: [1, 2], start: "00:30", end: "01:30" });
  });
});
