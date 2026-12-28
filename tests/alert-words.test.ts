import { describe, expect, it } from "vitest";
import { moreOf, whenOf, whereOf } from "@/components/alerts/words";

const now = Date.parse("2026-12-28T15:00:00Z"); // 10:00 am in Toronto

describe("when an alert applies", () => {
  it("gives a time today", () => {
    expect(whenOf({ startsAt: "2026-12-28T12:12:00Z", endsAt: null }, now)).toBe("Since 7:12 am");
  });

  it("gives the day within a week, and a date further away", () => {
    const alert = { startsAt: "2026-12-09T10:21:00Z", endsAt: "2026-12-30T03:00:00Z" };
    expect(whenOf(alert, now)).toBe("Since Dec 9, until Tuesday at 10:00 pm");
  });

  it("gives the year when it isn't this one", () => {
    const museum = { startsAt: "2022-12-09T12:30:00Z", endsAt: null };
    expect(whenOf(museum, now)).toBe("Since Dec 9, 2022");
  });

  it("says when one starts", () => {
    expect(whenOf({ startsAt: "2026-12-29T04:00:00Z", endsAt: null }, now)).toBe("Starts 11:00 pm");
  });

  it("works with only an end, or neither", () => {
    expect(whenOf({ startsAt: null, endsAt: "2026-12-29T03:00:00Z" }, now)).toBe("Until 10:00 pm");
    expect(whenOf({ startsAt: null, endsAt: null }, now)).toBeNull();
  });
});

describe("where an alert applies", () => {
  const names = { "st-clair": "St Clair", rosedale: "Rosedale", "bloor-yonge": "Bloor-Yonge" };
  const stationIds = ["st-clair", "rosedale", "bloor-yonge"];

  it("names the two ends and the direction", () => {
    const alert = { stationIds, direction: "Southbound", title: "Trains are slower" };
    expect(whereOf(alert, names)).toBe("St Clair to Bloor-Yonge, Southbound only");
  });

  it("doesn't repeat the title", () => {
    const title = "No service southbound from St Clair to Bloor-Yonge";
    expect(whereOf({ stationIds, direction: "Southbound", title }, names)).toBeNull();
  });
});

it("leaves out a description that repeats the title", () => {
  const title = "Detour via Queen St W.";
  expect(moreOf({ title, description: "Detour via Queen St W" })).toBeNull();
  expect(moreOf({ title, description: "" })).toBeNull();
  expect(moreOf({ title, description: "Because of road work." })).toBe("Because of road work.");
});
