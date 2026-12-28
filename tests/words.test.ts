import { describe, expect, it } from "vitest";
import {
  aboutClock,
  awayText,
  clockOf,
  daysText,
  departures,
  greeting,
  isOvernight,
  leaveLines,
  otherWayText,
  scheduledText,
  tripText,
  walkText,
  whenText,
} from "@/lib/client/words";
import type { RideReport, Step, Verdict } from "@/lib/types";

// 7:42 am on Monday in Toronto.
const now = Date.parse("2026-12-28T12:42:00Z");
const verdict = (part: Partial<Verdict>) => part as Verdict;

describe("the words around a commute", () => {
  it("greets people by Toronto's clock", () => {
    expect(greeting(now)).toBe("Good morning");
    expect(greeting(Date.parse("2026-12-28T18:00:00Z"))).toBe("Good afternoon");
    expect(greeting(Date.parse("2026-12-29T03:00:00Z"))).toBe("Good evening");
  });

  it("writes times and days the way people say them", () => {
    expect([clockOf("00:05"), clockOf("12:00"), clockOf("17:30")]).toEqual([
      "12:05 am",
      "12:00 pm",
      "5:30 pm",
    ]);
    expect(daysText([5, 1, 2, 3, 4])).toBe("Weekdays");
    expect(daysText([1, 3, 5])).toBe("Mon, Wed and Fri");
    expect(daysText([2])).toBe("Tue");
  });

  it("knows a trip that ends the next day", () => {
    expect(isOvernight({ start: "23:00", end: "00:30" })).toBe(true);
    expect(isOvernight({ start: "08:00", end: "09:00" })).toBe(false);
    expect(isOvernight({ start: "08:00", end: "" })).toBe(false);
  });

  it("says when a commute is on", () => {
    const at = (startsAt: string, active = false) => whenText(verdict({ startsAt, active }), now);
    expect(at("2026-12-28T12:00:00Z", true)).toBe("On now");
    expect(at("2026-12-28T22:00:00Z")).toBe("Today at 5:00 pm");
    expect(at("2026-12-29T13:00:00Z")).toBe("Tomorrow at 8:00 am");
    expect(at("2026-12-31T13:00:00Z")).toBe("Thursday at 8:00 am");
  });

  it("rounds when you'd arrive to the closest minute", () => {
    expect(aboutClock("2026-12-28T13:46:40Z")).toBe("about 8:47");
  });

  it("says how to go another way", () => {
    const way = {
      routeId: "501",
      mode: "streetcar" as const,
      from: { id: "1", name: "Richmond St West at York St" },
      to: { id: "2", name: "Queen St West at Triller Ave" },
      walkBefore: 8,
      walkAfter: 0,
      departs: "2026-12-28T13:01:40Z",
      arrives: "2026-12-28T13:28:10Z",
    };
    expect(otherWayText(way)).toEqual({
      take: "Take the 501 from Richmond St West at York St, 8\u00a0min\u00a0walk.",
      off: "Get off at Queen St West at Triller Ave.",
      times: "Leaves 8:01, there about 8:28",
    });
  });

  it("labels a scheduled time with its day", () => {
    const text = (at: string) =>
      scheduledText(verdict({ nextScheduled: { routeId: "504", at } }), now);
    expect(text("2026-12-28T14:12:00Z")).toBe("The next 504 is scheduled for 9:12 am.");
    expect(text("2026-12-29T10:12:00Z")).toBe("The next 504 is scheduled for 5:12 am tomorrow.");
    expect(scheduledText(verdict({ nextScheduled: null }), now)).toBeNull();
  });
});

describe("when to leave", () => {
  const arrival = {
    leaveAt: "",
    arriveAt: "",
    text: "Leave now and you'd arrive about 8:20, 40 min early",
  };
  const leaveBy = (at: string, late = false) => ({ at, about: false, late, text: "Leave by" });
  const lines = (part: Partial<Verdict>) => leaveLines(verdict(part), { end: "09:00" }, now);

  it("puts the latest time first, and says so when it is too late", () => {
    const soon = "2026-12-28T12:50:00Z";
    expect(lines({ arrival, leaveBy: leaveBy(soon) })).toEqual([
      "Leave by",
      "Leave now and you'd arrive about 8:20",
    ]);
    expect(lines({ arrival, leaveBy: leaveBy("2026-12-28T12:42:00Z", true) })).toEqual([
      "Leave by",
      "It's too late to arrive by 9:00",
    ]);
  });

  it("holds nobody back with a time that is unknown or has gone by", () => {
    expect(lines({ arrival, leaveBy: null })).toEqual([arrival.text]);
    expect(lines({ arrival, leaveBy: leaveBy("2026-12-28T12:41:00Z") })).toEqual([arrival.text]);
    expect(lines({ arrival: null, leaveBy: null })).toEqual([]);
  });
});

describe("departures", () => {
  const from = "2026-12-28T12:42:00Z";
  it("puts the first one apart from the next two", () => {
    expect(departures([2, 9, 17, 25], from)).toEqual({
      first: "2",
      unit: "min",
      later: "then 9, 17 min",
    });
  });
  it("says Due, and gives clock times after an hour", () => {
    expect(departures([0], from)).toEqual({ first: "Due", unit: "", later: null });
    expect(departures([20, 78], from)?.later).toBe("then 9:00");
    expect(departures([20, 30, 78], from)?.later).toBe("then 30 min, 9:00");
  });
  it("doesn't list more that are due now", () => {
    expect(departures([0, 0, 2, 7, 9], from)?.later).toBe("then 2, 7 min");
    expect(departures([0, 0], from)?.later).toBeNull();
  });
  it("is null when nothing is coming", () => {
    expect(departures([], from)).toBeNull();
  });
});

describe("a trip in words", () => {
  const steps: Step[] = [
    { kind: "walk", minutes: 6, place: "Home" },
    { kind: "ride", routeId: "25", mode: "bus", directionId: 0, fromId: "1", toId: "2" },
    { kind: "ride", routeId: "1", mode: "subway", directionId: 0, fromId: "a", toId: "b" },
  ];
  it("names the ride with the problem", () => {
    const rides = [{ trouble: null }, { trouble: "disrupted" }] as RideReport[];
    expect(tripText(steps, rides)).toBe("Your trip: walk 6 min, then 25, then Line 1 (disrupted)");
  });
  it("says where a walk starts or ends", () => {
    expect(walkText({ minutes: 6, place: "Home" }, true)).toBe("Walk 6 min from Home");
    expect(walkText({ minutes: 6, place: "Office" }, false)).toBe("Walk 6 min to Office");
    expect(walkText({ minutes: 6, place: null }, false)).toBe("Walk 6 min");
  });
});

describe("how far away", () => {
  it("rounds to 10 m, and to a tenth of a km from 1 km", () => {
    expect([52, 994, 996, 1144].map(awayText)).toEqual([
      "50 m away",
      "990 m away",
      "1.0 km away",
      "1.1 km away",
    ]);
  });
});
