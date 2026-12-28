import { describe, expect, it } from "vitest";
import { isWatched, windowOf } from "@/lib/commutes/window";
import { atToronto, clock, minutesOf } from "@/lib/time";

const at = (date: string, time: string) => atToronto(date, minutesOf(time));
const weekdays = { days: [1, 2, 3, 4, 5], start: "08:00", end: "09:00" };
const fridayNight = { days: [5], start: "23:30", end: "00:30" };

// December 28, 2026 is a Monday.
describe("the trip that is on now or next", () => {
  it.each([
    ["before it starts", "2026-12-28", "06:00", "2026-12-28", false, true],
    ["when it starts", "2026-12-28", "08:00", "2026-12-28", true, true],
    ["in its last minute", "2026-12-28", "09:00", "2026-12-28", true, true],
    ["after it ends", "2026-12-28", "09:01", "2026-12-29", false, false],
    ["on Friday evening", "2027-01-01", "18:00", "2027-01-04", false, false],
  ])("%s", (_name, date, time, day, active, today) => {
    const window = windowOf(weekdays, at(date, time));
    expect(window).toMatchObject({ active, today });
    expect(window.start).toEqual(at(day, "08:00"));
  });

  it("is a week away when today's only one has ended", () => {
    const mondays = { ...weekdays, days: [1] };
    expect(windowOf(mondays, at("2026-12-28", "10:00")).start).toEqual(at("2027-01-04", "08:00"));
  });

  it("belongs to the day it starts when it runs past midnight", () => {
    const window = windowOf(fridayNight, at("2027-01-02", "00:15"));
    expect(window).toMatchObject({ active: true, today: true });
    expect(window.start).toEqual(at("2027-01-01", "23:30"));
    expect(windowOf(fridayNight, at("2027-01-01", "00:15")).active).toBe(false);
  });

  it("keeps its time when the clocks change", () => {
    const sundays = { days: [7], start: "08:00", end: "09:00" };
    expect(clock(windowOf(sundays, at("2026-03-07", "20:00")).start)).toBe("8:00 am");
  });
});

describe("when notifications watch a trip", () => {
  it("is from an hour before it starts until it ends", () => {
    expect(isWatched(weekdays, at("2026-12-28", "06:59"))).toBe(false);
    expect(isWatched(weekdays, at("2026-12-28", "07:00"))).toBe(true);
    expect(isWatched(weekdays, at("2026-12-28", "09:00"))).toBe(true);
    expect(isWatched(weekdays, at("2026-12-28", "09:01"))).toBe(false);
    expect(isWatched(weekdays, at("2027-01-02", "08:30"))).toBe(false);
  });

  it("can begin the evening before", () => {
    const earlySaturday = { days: [6], start: "00:20", end: "01:00" };
    expect(isWatched(earlySaturday, at("2027-01-01", "23:30"))).toBe(true);
    expect(isWatched(earlySaturday, at("2027-01-01", "23:10"))).toBe(false);
  });
});
