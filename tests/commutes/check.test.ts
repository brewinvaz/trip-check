import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkCommute, disruptionsFor } from "@/lib/server/check";
import * as feeds from "@/lib/server/feeds";
import { otherWayFor } from "@/lib/server/other-way";
import * as timetable from "@/lib/server/timetable";
import type { Alert, Arrival, Commute, Platform, Station, Step, Verdict } from "@/lib/types";
import {
  alert,
  closure,
  detour,
  down,
  king,
  line1,
  live,
  now,
  slowZone,
  stations,
  streetcar,
  train,
} from "./fixtures";

vi.mock("@/lib/server/feeds");
vi.mock("@/lib/server/timetable");
vi.mock("@/lib/server/other-way");

const commuteOf = (steps: Step[]): Commute => ({
  id: "c1",
  name: "Work",
  days: [1, 2, 3, 4, 5],
  start: "08:00",
  end: "09:00",
  remind: false,
  steps,
});
/** The 504, Line 1, then a walk. */
const commute = commuteOf([
  streetcar(),
  train("1", "king", "osgoode"),
  { kind: "walk", minutes: 5, place: "Office" },
]);

const inMinutes = (minutes: number) => new Date(now.getTime() + minutes * 60_000).toISOString();
const arrival = (minutes: number, change: Partial<Arrival> = {}): Arrival => ({
  routeId: "504",
  mode: "streetcar",
  towards: "Dundas West Station",
  directionId: 0,
  tripId: "t",
  vehicleId: null,
  at: inMinutes(minutes),
  crowding: null,
  lateness: null,
  ...change,
});
const platform = (lineId: string, directionId: 0 | 1): Platform => ({
  code: `${lineId}-${directionId}`,
  lineId,
  directionId,
  towards: "",
  stepFree: true,
});
/** Every platform has the same trains. */
const trains = (minutes: number[], feed = live) =>
  vi
    .mocked(feeds.getTrainTimes)
    .mockImplementation(async ({ platforms }) =>
      platforms.map((one) => ({ platform: one, feed, minutes })),
    );
const alerts = (active: Alert[]) =>
  vi.mocked(feeds.getAlerts).mockResolvedValue({ feed: live, active, upcoming: [] });

beforeEach(() => {
  vi.mocked(timetable.getRoute).mockImplementation(async (id) => (id === "504" ? king : null));
  vi.mocked(timetable.getLines).mockResolvedValue([line1]);
  vi.mocked(timetable.rideOptions).mockResolvedValue([]);
  vi.mocked(timetable.getStations).mockResolvedValue(stations as Station[]);
  vi.mocked(timetable.getStation).mockImplementation(
    async (id) =>
      ({
        id,
        name: `${id} Station`,
        platforms: [platform("2", 0), platform("1", 1), platform("1", 0)],
      }) as Station,
  );
  vi.mocked(timetable.getStop).mockResolvedValue(null);
  vi.mocked(timetable.dueAt).mockResolvedValue(null);
  vi.mocked(timetable.rideMinutes).mockImplementation(async ({ mode }) =>
    mode === "subway" ? 6 : 12,
  );
  vi.mocked(timetable.usualGap).mockResolvedValue(4);
  vi.mocked(timetable.nextScheduled).mockResolvedValue([inMinutes(45)]);
  vi.mocked(timetable.departuresFor).mockResolvedValue([]);
  vi.mocked(feeds.getArrivals).mockResolvedValue({
    feed: live,
    arrivals: [arrival(4.5)],
    cancelled: [],
  });
  trains([2, 21, 25]);
  alerts([]);
});

describe("checking a commute", () => {
  it("brings the live times, the timetable and the rules together", async () => {
    // The 504 at 8:04:30 takes 12 minutes. With 3 for the change that is 8:19:30, for the train at 8:21.
    expect(await checkCommute(commute, now)).toMatchObject({
      level: "ok",
      headline: "Yes, your trip looks okay",
      reasons: [],
      rides: [
        { fromName: "King St at Parliament St", next: [4], minutes: 12, every: null },
        { fromName: "King", toName: "Osgoode", towards: "Vaughan", next: [1, 5], minutes: 6 },
      ],
      arrival: { text: "Leave now and you'd arrive about 8:32, 28 min early" },
      nextScheduled: null,
      active: true,
      startsAt: now.toISOString(),
      checkedAt: now.toISOString(),
    });
  });

  it("looks for another way only around one ride that is hit, from when they'd be there", async () => {
    const way = { routeId: "97" } as Verdict["otherWay"];
    vi.mocked(otherWayFor).mockReset().mockResolvedValue(way);
    expect((await checkCommute(commute, now)).otherWay).toBeNull();
    expect(otherWayFor).not.toHaveBeenCalled();

    const shut = alert({ stationIds: ["king", "union"], title: "No service" });
    alerts([shut]);
    expect((await checkCommute(commute, now)).otherWay).toEqual(way);
    // The 504 at 8:04:30, 12 minutes on board, and 3 minutes for the change.
    const [state, , ready] = vi.mocked(otherWayFor).mock.lastCall ?? [];
    expect([state?.plan.label, ready?.toISOString()]).toEqual(["Line 1", inMinutes(19.5)]);

    vi.mocked(otherWayFor).mockClear();
    alerts([shut, detour(["w1"])]);
    expect((await checkCommute(commute, now)).otherWay).toBeNull();
    expect(otherWayFor).not.toHaveBeenCalled();
  });

  it("asks only about the platform that the train leaves from", async () => {
    await checkCommute(commute, now);
    const [station] = vi.mocked(feeds.getTrainTimes).mock.lastCall ?? [];
    expect(station?.platforms.map(({ code }) => code)).toEqual(["1-0"]);
  });

  it("counts only its own route and direction, and a vehicle that doesn't say which way", async () => {
    vi.mocked(feeds.getArrivals).mockResolvedValue({
      feed: live,
      cancelled: [],
      arrivals: [
        arrival(1, { directionId: 1 }),
        arrival(2, { routeId: "501" }),
        arrival(3, { directionId: null }),
      ],
    });
    expect((await checkCommute(commute, now)).rides[0]?.next).toEqual([3]);
  });

  it("leaves out a vehicle that turns off before the stop where the ride ends", async () => {
    const due: Record<string, string[]> = { short: ["w1", "w2"], long: ["w1", "w4"] };
    vi.mocked(timetable.dueAt).mockImplementation(async (tripId, stopId, near) =>
      due[tripId]?.includes(stopId) ? near : null,
    );
    vi.mocked(feeds.getArrivals).mockResolvedValue({
      feed: live,
      cancelled: [],
      arrivals: [
        arrival(2, { tripId: "short", towards: "Distillery" }),
        arrival(5, { tripId: "long", towards: "Dundas West Station" }),
        arrival(9, { tripId: "not in the timetable" }),
      ],
    });
    expect((await checkCommute(commute, now)).rides[0]).toMatchObject({
      next: [5, 9],
      towards: "Dundas West Station",
    });
  });

  it("has no arrival time, and no times after the ride that is disrupted", async () => {
    alerts([detour(["w1"])]);
    const verdict = await checkCommute(commute, now);
    expect(verdict).toMatchObject({ level: "disrupted", arrival: null });
    expect(verdict.rides).toMatchObject([
      { trouble: "disrupted", next: [4] },
      { trouble: null, next: [], every: null },
    ]);
  });

  it("says when the next one is scheduled if nothing is coming", async () => {
    vi.mocked(feeds.getArrivals).mockResolvedValue({ feed: live, arrivals: [], cancelled: [] });
    expect(await checkCommute(commute, now)).toMatchObject({
      level: "not_running",
      reasons: ["504: Nothing is coming to King St at Parliament St right now"],
      nextScheduled: { routeId: "504", at: inMinutes(45) },
      arrival: null,
    });
    expect(timetable.nextScheduled).toHaveBeenCalledWith("w1", "504", 0, now, 1);
  });

  it("says the latest they can leave, from the timetable once live times run out", async () => {
    // Boards at 8:24 for 12 minutes, 3 to change, 2 of waiting, 6 on the train and a walk of 5: 8:52.
    vi.mocked(timetable.departuresFor).mockResolvedValue([14, 24, 34].map(inMinutes));
    expect((await checkCommute(commute, now)).leaveBy).toEqual({
      at: inMinutes(24),
      about: true,
      late: false,
      text: "Leave by about 8:24 to arrive by 9:00",
    });
    vi.mocked(feeds.getArrivals).mockResolvedValue({
      feed: live,
      arrivals: [arrival(4.5)],
      cancelled: [arrival(24)],
    });
    expect((await checkCommute(commute, now)).leaveBy).toMatchObject({ at: inMinutes(14) });
    alerts([detour(["w1"])]);
    expect(await checkCommute(commute, now)).toMatchObject({ level: "disrupted", leaveBy: null });
  });

  it("says that the one they would have taken is cancelled, and never counts it", async () => {
    const off = (...minutes: number[]) =>
      vi.mocked(feeds.getArrivals).mockResolvedValue({
        feed: live,
        arrivals: [arrival(12)],
        cancelled: minutes.map((one) => arrival(one)),
      });
    off(5, 9);
    expect(await checkCommute(commute, now)).toMatchObject({
      level: "ok",
      notes: ["504: the 8:05 am is cancelled"],
      rides: [{ next: [12] }, {}],
    });
    // The one after the next isn't theirs to miss.
    off(20);
    expect((await checkCommute(commute, now)).notes).toEqual([]);
  });

  it("never calls a cancelled one the next that is scheduled", async () => {
    vi.mocked(feeds.getArrivals).mockResolvedValue({
      feed: live,
      arrivals: [],
      cancelled: [arrival(40)],
    });
    vi.mocked(timetable.nextScheduled).mockResolvedValue([inMinutes(40), inMinutes(55)]);
    expect(await checkCommute(commute, now)).toMatchObject({
      level: "not_running",
      notes: ["504: the 8:40 am is cancelled"],
      nextScheduled: { routeId: "504", at: inMinutes(55) },
    });
  });

  it("looks past a weekend without service, and at trains too", async () => {
    const monday = inMinutes(3 * 24 * 60);
    trains([]);
    vi.mocked(timetable.nextScheduled).mockImplementation(async (_stop, _route, _way, after) =>
      after.getTime() - now.getTime() >= 2 * 24 * 60 * 60_000 ? [monday] : [],
    );
    expect(await checkCommute(commute, now)).toMatchObject({
      level: "not_running",
      nextScheduled: { routeId: "1", at: monday },
    });
  });

  it("can't tell when one ride's times aren't live, and shows none of them", async () => {
    trains([2], down);
    const verdict = await checkCommute(commute, now);
    expect(verdict).toMatchObject({
      level: "unknown",
      reasons: ["Line 1: We can't get live times right now"],
      arrival: null,
    });
    expect(verdict.rides[1]?.next).toEqual([]);
  });

  it("asks for a change when the timetable no longer has a ride", async () => {
    const gone = commuteOf([streetcar("w1", "old"), train("1", "king", "union")]);
    const verdict = await checkCommute(gone, now);
    expect(verdict).toMatchObject({
      level: "unknown",
      headline: "We can't tell right now",
      reasons: ["504: This ride isn't in the timetable any more, so edit the commute"],
      arrival: null,
    });
    expect(verdict.rides).toHaveLength(2);
  });
});

describe("what to tell people about", () => {
  it("is every active disruption that hits a ride, starting with its route", async () => {
    const tonight = { ...alert({ id: "later" }), startsAt: "2026-12-29T04:00:00Z" };
    const onLine1 = alert({ id: "both", stationIds: ["king", "union"], kind: "delay" });
    const found = await disruptionsFor(
      commute,
      [detour(["w1"]), slowZone, closure, tonight, onLine1],
      now,
    );
    expect(found).toMatchObject([
      { reason: "504: Detour via Queen St", effect: "disrupted" },
      { id: "both", reason: "Line 1: No service", effect: "slower" },
    ]);
  });
});
