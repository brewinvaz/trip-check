import { beforeEach, describe, expect, it, vi } from "vitest";
import { readCommute } from "@/lib/server/commute-input";
import * as timetable from "@/lib/server/timetable";
import type { CommuteInput, Station, Step } from "@/lib/types";
import { king, line1, stations, streetcar, train } from "./fixtures";

vi.mock("@/lib/server/timetable");

beforeEach(() => {
  vi.mocked(timetable.getRoute).mockImplementation(async (id) => (id === "504" ? king : null));
  vi.mocked(timetable.getLines).mockResolvedValue([line1]);
  vi.mocked(timetable.rideOptions).mockResolvedValue([]);
  vi.mocked(timetable.getStations).mockResolvedValue(stations as Station[]);
});

const walk = (minutes: number, place: string | null = null): Step => ({
  kind: "walk",
  minutes,
  place,
});
const good: CommuteInput = {
  remind: false,
  name: "Work",
  days: [1, 2, 3],
  start: "08:00",
  end: "09:00",
  steps: [walk(4), streetcar(), train("1", "king", "osgoode"), walk(6, "Office")],
};
const read = (change: Record<string, unknown> = {}) => readCommute({ ...good, ...change });
const problem = async (change: Record<string, unknown>) => {
  try {
    await read(change);
  } catch (error) {
    return error;
  }
  throw new Error("that should have been refused");
};

describe("reading a commute", () => {
  it("takes rides and walks as they are", async () => {
    expect(await read()).toEqual(good);
  });

  it("tidies names, days and places, and keeps nothing it doesn't know", async () => {
    const steps = [{ ...streetcar(), extra: 1 }, walk(6, "  ")];
    expect(await read({ name: "  Work ", days: [3, 1, 3], steps, id: "x" })).toEqual({
      ...good,
      days: [1, 3],
      steps: [streetcar(), walk(6)],
    });
  });

  it("puts the kind and direction of a ride right", async () => {
    const steps = [
      { ...streetcar(), mode: "bus" },
      { ...train("1", "union", "king"), directionId: 0 },
    ];
    expect((await read({ steps })).steps).toMatchObject([
      { mode: "streetcar" },
      { directionId: 1 },
    ]);
  });

  it("allows a trip that ends the next day", async () => {
    expect(await read({ start: "23:30", end: "00:30" })).toMatchObject({ end: "00:30" });
  });

  it("allows four rides with walks between them all", async () => {
    const steps = [1, 2, 3, 4].flatMap(() => [walk(1), streetcar()]);
    expect((await read({ steps: [...steps, walk(1)] })).steps).toHaveLength(9);
  });
});

describe("the field that needs fixing", () => {
  it.each([
    ["name", { name: "  " }, "Give this commute a name."],
    ["name", { name: "x".repeat(61) }, "Use a shorter name, up to 60 characters."],
    ["name", { name: "Wo\0rk" }, "Type the name again. It has a hidden character."],
    ["days", { days: [] }, "Choose at least one day."],
    ["days", { days: [0, 8] }, "Choose at least one day."],
    ["start", { start: "24:00" }, "Choose when you leave."],
    ["end", { end: "9:00" }, "Choose when you want to arrive."],
    ["end", { end: "08:00" }, "Choose a time that is after you leave."],
    ["steps", { steps: [] }, "Add at least one ride."],
    ["steps", { steps: [walk(5)] }, "Add at least one ride."],
    ["steps", { steps: Array(5).fill(streetcar()) }, "Use up to 4 rides."],
    ["steps.1", { steps: [streetcar(), walk(0)] }, "A walk is 1 to 60 whole minutes."],
    ["steps.1", { steps: [streetcar(), walk(2.5)] }, "A walk is 1 to 60 whole minutes."],
    [
      "steps.1",
      { steps: [streetcar(), walk(2, "x".repeat(41))] },
      "Use a shorter place name, up to 40 characters.",
    ],
    [
      "steps.1",
      { steps: [streetcar(), walk(2, "Off\0ice")] },
      "Type the place again. It has a hidden character.",
    ],
    [
      "steps.1",
      { steps: [streetcar(), walk(2, "Office \ud83d")] },
      "Type the place again. It has a hidden character.",
    ],
    [
      "steps.2",
      { steps: [streetcar(), walk(2), walk(3)] },
      "That is two walks in a row. Make them one walk.",
    ],
    [
      "steps.1",
      { steps: [walk(3), streetcar("w4", "w1")] },
      "Choose where you get on, what you take, and a later stop to get off at.",
    ],
  ])("%s", async (code, change, message) => {
    expect(await problem(change)).toMatchObject({ status: 400, code, message });
  });
});
