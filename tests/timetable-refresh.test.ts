import { describe, expect, it } from "vitest";
import { hasStarted, isNewer, isTimeToLook, whyNot } from "@/lib/server/timetable/refresh-rules";
import { atToronto, MINUTE } from "@/lib/time";

const at = (date: string, hour: number) => atToronto(date, hour * 60).getTime();
const ours = {
  changed: { surface: "2026-12-21", subway: "2026-12-24" },
  surface: { from: "2026-12-20", to: "2027-01-02" },
  subway: { from: "2026-12-20", to: "2027-01-02" },
};
const next = {
  changed: { surface: "2026-12-30", subway: "2026-12-24" },
  surface: { from: "2027-01-03", to: "2027-02-13" },
  subway: ours.subway,
};
const counts = { lines: 5, stations: 109, routes: 213, stops: 9010, trips: 185_000 };

describe("when to look for a newer timetable", () => {
  it("looks at the start only when ours is about to end, has ended or isn't there", () => {
    const start = { at: null, failures: 0 };
    expect(isTimeToLook(start, ours, at("2026-12-29", 12))).toBe(false);
    expect(isTimeToLook(start, ours, at("2026-12-30", 12))).toBe(true);
    expect(isTimeToLook(start, ours, at("2027-01-20", 12))).toBe(true);
    expect(isTimeToLook(start, null, at("2026-12-29", 12))).toBe(true);
  });

  it("goes by the download that ends first", () => {
    const now = at("2027-01-05", 12);
    expect(isTimeToLook({ at: null, failures: 0 }, next, now)).toBe(true);
  });

  it("looks once each morning", () => {
    const looked = { at: at("2026-12-28", 12), failures: 0 };
    expect(isTimeToLook(looked, ours, at("2026-12-28", 23))).toBe(false);
    expect(isTimeToLook(looked, ours, at("2026-12-29", 4))).toBe(false);
    expect(isTimeToLook(looked, ours, at("2026-12-29", 6))).toBe(true);
    const later = { at: at("2026-12-29", 6), failures: 0 };
    expect(isTimeToLook(later, ours, at("2026-12-29", 7))).toBe(false);
  });

  it("tries again an hour after a failure, three times", () => {
    const now = at("2026-12-28", 12);
    const after = (failures: number, minutes: number) =>
      isTimeToLook({ at: now - minutes * MINUTE, failures }, ours, now);
    expect(after(1, 30)).toBe(false);
    expect(after(1, 60)).toBe(true);
    expect(after(2, 60)).toBe(true);
    expect(after(3, 60)).toBe(false);
  });
});

describe("whether a timetable is newer", () => {
  it("compares both downloads", () => {
    expect(isNewer(ours.changed, ours)).toBe(false);
    expect(isNewer({ ...ours.changed, subway: "2026-12-28" }, ours)).toBe(true);
    expect(isNewer(ours.changed, null)).toBe(true);
  });

  it("waits for its first day", () => {
    expect(hasStarted(next, at("2027-01-02", 23))).toBe(false);
    expect(hasStarted(next, at("2027-01-03", 1))).toBe(true);
  });
});

describe("whether to accept a new timetable", () => {
  const now = at("2027-01-03", 6);
  it("takes a whole one that covers today", () => {
    expect(whyNot({ counts, about: next }, ours, now)).toBeNull();
    expect(whyNot({ counts, about: next }, null, now)).toBeNull();
  });

  it("refuses one with parts missing", () => {
    const only = (part: Partial<typeof counts>) =>
      whyNot({ counts: { ...counts, ...part }, about: next }, ours, now);
    expect(only({ lines: 4 })).toBe("it has only 4 lines");
    expect(only({ stops: 12 })).toBe("it has only 12 stops");
    expect(only({ trips: 0 })).toBe("it has only 0 trips");
  });

  it("refuses one that has ended, or ends before ours", () => {
    expect(whyNot({ counts, about: ours }, null, now)).toBe("it ended on 2027-01-02");
    expect(whyNot({ counts, about: ours }, next, at("2026-12-30", 6))).toBe(
      "it ends before the one in use",
    );
  });
});
