import { describe, expect, it } from "vitest";
import {
  checkDraft,
  dayFirst,
  draftOf,
  emptyDraft,
  errorFrom,
  newWalk,
  optionFor,
  placeAfter,
  type RideDraft,
  rideFrom,
  stepError,
  toInput,
} from "@/lib/client/builder";
import type { CommuteInput, RideOption } from "@/lib/types";

const commute: CommuteInput = {
  remind: false,
  name: "Work",
  days: [1, 2, 3, 4, 5],
  start: "08:00",
  end: "09:00",
  steps: [
    { kind: "walk", minutes: 6, place: "Home" },
    { kind: "ride", routeId: "25", mode: "bus", directionId: 0, fromId: "10", toId: "12" },
    { kind: "ride", routeId: "2", mode: "subway", directionId: 1, fromId: "pape", toId: "bay" },
  ],
};
const option = (part: Partial<RideOption>): RideOption => ({
  routeId: "25",
  mode: "bus",
  directionId: 0,
  towards: "Pape Station",
  fromId: "10",
  fromName: "Don Mills Rd",
  to: [
    { id: "11", name: "Overlea Blvd", place: { kind: "stop", id: "11" } },
    { id: "12", name: "Pape Station", place: { kind: "station", id: "pape" } },
  ],
  ...part,
});

describe("a draft of a commute", () => {
  it("comes back the same after an edit that changes nothing", () => {
    expect(toInput(draftOf(commute))).toEqual(commute);
  });

  it("starts with one ride, on weekdays from 8 to 9", () => {
    const draft = emptyDraft();
    expect(draft).toMatchObject({ days: [1, 2, 3, 4, 5], start: "08:00", end: "09:00" });
    expect(draft.steps).toHaveLength(1);
  });

  it("asks again for a stop that had no match on the way back", () => {
    const [ride] = commute.steps.slice(1, 2);
    const draft = draftOf({
      ...commute,
      steps: [
        { ...ride, fromId: "" },
        { ...ride, toId: "" },
      ] as CommuteInput["steps"],
    });
    expect(draft.steps.map(stepError)).toEqual([
      "Choose where you get on.",
      "Choose where you get off.",
    ]);
  });

  it("gives every new step a key of its own", () => {
    const { steps } = draftOf(commute);
    expect([rideFrom(steps).key, newWalk(steps).key]).toEqual([4, 4]);
  });
});

describe("what to fix before saving", () => {
  it("is nothing for a finished commute", () => {
    expect(checkDraft(draftOf(commute))).toBeNull();
  });

  it("names each field that needs something", () => {
    const errors = checkDraft({ ...emptyDraft(), days: [], end: "08:00" });
    expect(errors).toMatchObject({
      name: "Give this commute a name.",
      days: "Choose at least one day.",
      times: "These can't be the same time.",
      steps: { 1: "Choose where you get on." },
    });
  });

  it("doesn't take two walks in a row, or a trip of walks", () => {
    const draft = draftOf(commute);
    const [walk] = draft.steps;
    if (!walk) throw new Error("no walk");
    const errors = checkDraft({ ...draft, steps: [walk, { ...walk, key: 9 }] });
    expect(errors?.steps[9]).toMatch(/second walk/);
    expect(errors?.trip).toBe("Add at least one ride.");
  });

  it.each(["", "0", "61", "2.5", "six"])("doesn't take a walk of %j minutes", (minutes) => {
    expect(stepError({ ...newWalk([]), minutes })).toMatch(/from 1 to 60/);
  });

  it("puts what the server refused beside its field", () => {
    const { steps } = draftOf(commute);
    expect(errorFrom("name", "Too long.", steps)?.name).toBe("Too long.");
    expect(errorFrom("end", "No.", steps)?.times).toBe("No.");
    expect(errorFrom("steps.1", "No.", steps)?.steps).toEqual({ 2: "No." });
    expect(errorFrom("too_many", "No.", steps)).toBeNull();
  });
});

describe("the next ride", () => {
  const ride = draftOf(commute).steps[1] as RideDraft;

  it("starts at the station when the last stop is at one", () => {
    expect(placeAfter(option({}), "12")).toEqual({ kind: "station", id: "pape" });
    expect(placeAfter(option({}), "11")).toEqual({ kind: "stop", id: "11" });
    expect(placeAfter(null, "11")).toBeNull();
  });

  it("finds the branch that reaches where you get off", () => {
    const short = option({ towards: "Overlea", to: [] });
    expect(optionFor([short, option({})], ride)?.towards).toBe("Pape Station");
    expect(optionFor([option({ directionId: 1 })], ride)).toBeNull();
  });

  it("lists night routes last, and leaves the rest as they were", () => {
    const ids = ["1", "304", "503", "32"].map((routeId) => option({ routeId }));
    expect(dayFirst(ids).map(({ routeId }) => routeId)).toEqual(["1", "503", "32", "304"]);
  });
});
