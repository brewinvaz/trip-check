import { describe, expect, it } from "vitest";
import { addDays, atToronto, clock, minutesOf, toronto } from "@/lib/time";

describe("Toronto time", () => {
  it("reads the clock in winter and in summer", () => {
    expect(toronto("2026-01-05T13:00:00Z")).toMatchObject({
      date: "2026-01-05",
      minutes: 480,
      weekday: 1,
    });
    expect(toronto("2026-07-05T12:00:00Z")).toMatchObject({
      date: "2026-07-05",
      minutes: 480,
      weekday: 7,
    });
  });

  it("turns a date and minutes into a moment, past midnight too", () => {
    expect(atToronto("2026-01-05", 480).toISOString()).toBe("2026-01-05T13:00:00.000Z");
    expect(atToronto("2026-07-05", 1500).toISOString()).toBe("2026-07-06T05:00:00.000Z");
  });

  it("is right on both sides of a clock change", () => {
    expect(atToronto("2026-03-08", 60).toISOString()).toBe("2026-03-08T06:00:00.000Z");
    expect(atToronto("2026-03-08", 240).toISOString()).toBe("2026-03-08T08:00:00.000Z");
  });

  it("says times the way people do", () => {
    expect(clock("2026-01-05T13:47:00Z")).toBe("8:47 am");
    expect(minutesOf("08:30")).toBe(510);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
