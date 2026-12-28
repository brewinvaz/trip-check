import { describe, expect, it } from "vitest";
import { arrivalText, followTrip, leavingFor, type TimedRide } from "@/lib/commutes/arrival";
import { atToronto, minutesOf, shortClock } from "@/lib/time";
import type { Walk } from "@/lib/types";

const at = (time: string, date = "2026-12-28") => atToronto(date, minutesOf(time));
const eight = at("08:00");
const walk = (minutes: number): Walk => ({ kind: "walk", minutes, place: null });
/** `coming` is in minutes after 8:00, when these trips are looked at. */
const ride = (
  coming: number[],
  onBoard: number | null,
  gap: number | null = null,
  open = true,
): TimedRide => ({
  kind: "ride",
  coming,
  open,
  onBoard: async () => onBoard,
  usualGap: async () => gap,
});
const arrives = async (steps: (TimedRide | Walk)[]) => {
  const { arriveAt } = await followTrip(steps, eight, eight);
  return arriveAt && shortClock(arriveAt);
};

describe("a trip from the door to the office", () => {
  // A bus, Line 2, Line 1, then a 6 minute walk.
  const trip = [ride([2, 12], 11), ride([14, 18, 21], 9), ride([], 8, 5), walk(6)];
  const commute = { days: [1, 2, 3, 4, 5], start: "08:00", end: "09:00" };

  it("adds up the waits, the rides, the changes and the walk", async () => {
    // On the bus 8:02 to 8:13. At Line 2 at 8:16, on it 8:18 to 8:27. At Line 1 at 8:30, where one
    // comes every 5 minutes, so on it 8:32:30 to 8:40:30. Then the walk, until 8:46:30.
    const { arriveAt } = await followTrip(trip, eight, eight);
    expect(arriveAt).toEqual(at("08:47"));
  });

  it("says it in one sentence", async () => {
    const { arriveAt } = await followTrip(trip, eight, eight);
    const leaving = leavingFor(commute, at("07:15"));
    expect(arrivalText(leaving, arriveAt ?? eight)).toBe(
      "Leave at 8:00 and you'd arrive about 8:47, 13 min early",
    );
  });

  it("counts later rides from when you'd be there, or says how often they come", async () => {
    const { rides } = await followTrip(trip, eight, eight);
    expect(rides).toEqual([
      { there: 0, next: [2, 12], every: null, minutes: 11 },
      { there: 16, next: [2, 5], every: null, minutes: 9 },
      { there: 30, next: [], every: 5, minutes: 8 },
    ]);
  });
});

describe("walks and changes", () => {
  it("counts a walk first, last and between rides", async () => {
    expect(await arrives([walk(5), ride([3, 7], 10)])).toBe("8:17");
    expect(await arrives([ride([3], 10), walk(4)])).toBe("8:17");
  });

  it("adds 3 minutes for a change, unless there is a walk", async () => {
    expect(await arrives([ride([0], 10), ride([12, 13], 10)])).toBe("8:23");
    expect(await arrives([ride([0], 10), walk(2), ride([12, 13], 10)])).toBe("8:22");
  });
});

describe("a ride that can't be timed", () => {
  const after = ride([1, 30], 10, 5);

  it.each([
    ["has no live or usual times", ride([], 10)],
    ["has no time on board", ride([5], null)],
    ["is disrupted or isn't live", ride([5], 10, 5, false)],
  ])("%s, so nothing after it has times", async (_name, stuck) => {
    const { rides, arriveAt } = await followTrip([walk(1), stuck, walk(1), after], eight, eight);
    expect(arriveAt).toBeNull();
    expect(rides[1]).toBeNull();
  });

  it("still shows what leaves from it", async () => {
    const { rides } = await followTrip([ride([1], 4), ride([9], 10, 5, false)], eight, eight);
    expect(rides[1]).toMatchObject({ next: [1], every: null, minutes: 10 });
  });
});

describe("when to leave", () => {
  const commute = { days: [1, 2, 3, 4, 5], start: "08:05", end: "09:00" };

  it("is the usual time until then, and now after it", () => {
    expect(leavingFor(commute, at("06:30"))).toEqual({
      leaveAt: at("08:05"),
      usual: true,
      arriveBy: at("09:00"),
    });
    expect(leavingFor(commute, at("08:20"))).toEqual({
      leaveAt: at("08:20"),
      usual: false,
      arriveBy: at("09:00"),
    });
  });

  it("has nothing to compare with after the trip and on other days", () => {
    for (const now of [at("12:00"), at("07:00", "2026-12-27")]) {
      expect(leavingFor(commute, now)).toEqual({ leaveAt: now, usual: false, arriveBy: null });
    }
  });
});

describe("the sentence", () => {
  const now = { leaveAt: eight, usual: false, arriveBy: at("09:00") };

  it("says early, late or right on time", () => {
    expect(arrivalText(now, at("08:52"))).toBe(
      "Leave now and you'd arrive about 8:52, 8 min early",
    );
    expect(arrivalText(now, at("09:05"))).toBe("Leave now and you'd arrive about 9:05, 5 min late");
    expect(arrivalText(now, at("09:00"))).toBe(
      "Leave now and you'd arrive about 9:00, right on time",
    );
  });

  it("only says when outside the trip's hours", () => {
    expect(arrivalText({ ...now, arriveBy: null }, at("08:47"))).toBe(
      "Leave now and you'd arrive about 8:47",
    );
  });
});
