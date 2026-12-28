import { describe, expect, it } from "vitest";
import { followTrip, type TimedRide } from "@/lib/commutes/arrival";
import { leaveBy, leaveByText } from "@/lib/commutes/leave-by";
import { atToronto, minutesOf } from "@/lib/time";
import type { Walk } from "@/lib/types";

const at = (time: string) => atToronto("2026-12-28", minutesOf(time));
const eight = at("08:00");
const walk = (minutes: number): Walk => ({ kind: "walk", minutes, place: null });
/** `coming` is in minutes after 8:00, when these trips are looked at. */
const ride = (coming: number[], onBoard: number | null, more: Partial<TimedRide> = {}) =>
  ({
    kind: "ride",
    coming,
    open: true,
    onBoard: async () => onBoard,
    usualGap: async () => 10,
    ...more,
  }) satisfies TimedRide;
const by = (
  steps: (TimedRide | Walk)[],
  end: string | null,
  scheduled: number[] = [],
  now = eight,
) => leaveBy(steps, scheduled, end === null ? null : at(end), now);
const says = async (...args: Parameters<typeof by>) => {
  const found = await by(...args);
  return found && args[1] && leaveByText(found, at(args[1]));
};

describe("the latest you can leave", () => {
  it("is for the last live departure that still arrives on time", async () => {
    // 8:05, 8:15 and 8:25, with 20 minutes on board.
    expect(await says([ride([5, 15, 25], 20)], "08:40")).toBe("Leave by 8:15 to arrive by 8:40");
  });

  it("counts right on time as on time, and a minute after as late", async () => {
    expect(await says([ride([5, 15], 20)], "08:35")).toBe("Leave by 8:15 to arrive by 8:35");
    expect(await says([ride([5, 15], 20)], "08:34")).toBe("Leave by 8:05 to arrive by 8:34");
  });

  it("takes off the walk before the first ride, and counts the one at the end", async () => {
    const trip = [walk(4), ride([3, 5, 15, 25], 20), walk(6)];
    expect(await says(trip, "08:41")).toBe("Leave by 8:11 to arrive by 8:41");
    // The 8:03 is gone by the time they have walked there.
    expect(await says(trip, "08:31")).toBe("Leave by 8:01 to arrive by 8:31");
    expect(await says(trip, "08:30")).toBe("Leave now: you'd arrive about 8:31, 1 min late");
  });

  it("makes the change, and is a guess when live times don't reach that far", async () => {
    // Off at 8:15 or 8:25, and 3 minutes to change: the 8:20, or half of 10 minutes from 8:28.
    const trip = [ride([5, 15], 10), ride([12, 20], 10)];
    expect(await says(trip, "08:32")).toBe("Leave by 8:05 to arrive by 8:32");
    expect(await says(trip, "08:43")).toBe("Leave by about 8:15 to arrive by 8:43");
  });

  it("goes on with the timetable where the live times run out", async () => {
    const trip = [ride([5, 15], 20)];
    expect(await says(trip, "09:00", [2, 12, 25, 35, 45])).toBe(
      "Leave by about 8:35 to arrive by 9:00",
    );
  });

  it("never waits for a scheduled time that is probably the last live one", async () => {
    // The 8:19 in the timetable is running early, as the live 8:15.
    expect(await says([ride([5, 15], 20)], "08:40", [9, 19])).toBe(
      "Leave by 8:15 to arrive by 8:40",
    );
  });

  it("says when it is already too late", async () => {
    expect(await by([ride([5, 15], 20)], "08:20")).toEqual({
      at: eight,
      about: false,
      late: true,
      arriveAt: at("08:25"),
    });
  });

  it("comes earlier when the bus does, and later ones are too late", async () => {
    const trip = (minutes: number) => [ride([minutes, minutes + 20], 20)];
    expect(await says(trip(10), "08:32")).toBe("Leave by 8:10 to arrive by 8:32");
    expect(await says(trip(14), "08:32")).toBe("Leave now: you'd arrive about 8:34, 2 min late");
  });

  it("is rounded down, so nobody misses it by some seconds", async () => {
    const now = new Date(eight.getTime() + 50_000);
    const found = await by([ride([5], 20)], "08:40", [], now);
    expect(found?.at).toEqual(at("08:05"));
  });

  it("is the same for the same departure, whenever it is checked", async () => {
    for (const leaves of ["08:20:00", "08:20:30", "08:20:59"]) {
      const departure = Date.parse(`2026-12-28T${leaves}-05:00`);
      for (let second = 0; second < 600; second += 7) {
        const now = new Date(eight.getTime() + second * 1000 + 123);
        const trip = [walk(4), ride([(departure - now.getTime()) / 60_000], 15)];
        const found = await by(trip, "08:45", [], now);
        expect(found).toMatchObject({ at: at("08:16"), about: false, late: false });
      }
    }
  });

  it("is the same as trying every minute", async () => {
    let seed = 7;
    const upTo = (most: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor((seed / 2147483648) * most);
    };
    const times = () => Array.from({ length: 6 }, () => upTo(80)).sort((a, b) => a - b);
    for (let round = 0; round < 200; round++) {
      const trip = [walk(1 + upTo(8)), ride(times(), 5 + upTo(15)), ride(times(), 5 + upTo(15))];
      const end = new Date(eight.getTime() + (20 + upTo(60)) * 60_000);
      let last: number | null = null;
      for (let minute = 0; minute <= 80; minute++) {
        const leaveAt = new Date(eight.getTime() + minute * 60_000);
        const { arriveAt, rides } = await followTrip(trip, leaveAt, eight);
        if (rides[0]?.every === null && arriveAt && arriveAt <= end) last = leaveAt.getTime();
      }
      const found = await leaveBy(trip, [], end, eight);
      expect(found && !found.late ? found.at.getTime() : null).toBe(last);
    }
  });

  it("is unknown when a ride is disrupted, not running or can't be timed", async () => {
    expect(await by([ride([5], 20, { open: false })], "09:00")).toBeNull();
    expect(await by([ride([5], 20), ride([30], 5, { open: false })], "09:00")).toBeNull();
    expect(await by([ride([5], null)], "09:00")).toBeNull();
    const never = { usualGap: async () => null };
    expect(await by([ride([5], 20), ride([], 5, never)], "09:00")).toBeNull();
  });

  it("is unknown on other days, and when no departure is known after the walk", async () => {
    expect(await by([ride([5], 20)], null)).toBeNull();
    expect(await by([walk(8), ride([5], 20)], "09:00")).toBeNull();
  });
});
