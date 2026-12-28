import { describe, expect, it } from "vitest";
import { dayParts, dayText, everyText, hoursText } from "@/components/route/hours";
import type { RouteHours } from "@/lib/types";

const eastbound: RouteHours = {
  directionId: 0,
  first: "2026-12-28T10:12:00Z",
  last: "2026-12-29T06:28:00Z",
  every: [5, 8],
};

describe("first and last trips", () => {
  it("are in Toronto time", () => {
    expect(hoursText([eastbound], 0)).toEqual({
      first: "5:12 am",
      last: "1:28 am",
      every: "5 to 8 min",
    });
  });

  it("say when there are none", () => {
    const none = { ...eastbound, first: null, last: null, every: null };
    expect(hoursText([none], 0)).toEqual({
      first: "None today",
      last: "None today",
      every: "Not now",
    });
    expect(hoursText([eastbound], 1)).toBeNull();
  });
});

it("says one number when the gap never changes", () => {
  expect(everyText([10, 10])).toBe("10 min");
  expect(everyText(null)).toBeNull();
});

describe("the parts of the day", () => {
  it("belong to the day before until 4 in the morning", () => {
    const late = dayParts(Date.parse("2026-12-29T06:00:00Z")); // 1:00 am on the 29th
    expect(late[0]?.at.toISOString()).toBe("2026-12-28T11:00:00.000Z");
    expect(late.at(-1)?.at.toISOString()).toBe("2026-12-29T06:30:00.000Z");
  });

  it("say when it isn't running, and give nothing for a day without trips", () => {
    const quiet = { name: "Night", hours: [{ ...eastbound, every: null }] };
    expect(dayText([{ name: "Midday", hours: [eastbound] }, quiet], 0)).toEqual([
      { name: "Midday", every: "every 5 to 8 min" },
      { name: "Night", every: "Not running" },
    ]);
    expect(dayText([quiet], 0)).toEqual([]);
  });
});
