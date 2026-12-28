import { beforeEach, expect, it, vi } from "vitest";
import type { Way } from "@/lib/commutes/other-way";
import { getPredictions } from "@/lib/server/feeds/predictions";
import { otherWayFor } from "@/lib/server/other-way";
import * as timetable from "@/lib/server/timetable";
import type { Alert, RouteAnswer } from "@/lib/types";
import { alert, live, now, running, stale, train } from "./fixtures";

vi.mock("@/lib/server/timetable");
vi.mock("@/lib/server/feeds/predictions");

const at = (minutes: number) => now.getTime() + minutes * 60_000;
const way = (routeId: string): Way => ({
  routeId,
  mode: "bus",
  directionId: 0,
  from: { id: "a", name: "A St" },
  to: { id: "c", name: "C St" },
  walkBefore: 2,
  walkAfter: 1,
});
const trip = (routeId: string, calls: [string, number][]) => ({
  tripId: `${routeId} ${calls.length}`,
  routeId,
  mode: "bus" as const,
  directionId: 0 as const,
  towards: "",
  vehicleId: null,
  stops: calls.map(([stopId, minutes]) => ({ stopId, at: at(minutes) })),
});
const buses = (...predictions: ReturnType<typeof trip>[]) =>
  vi.mocked(getPredictions).mockResolvedValue({ feed: live, predictions, cancelled: [] });

let day = 0;
/** Each call asks about another moment, because an answer is kept for 30 seconds. */
const ask = async (active: Alert[] = [], feed = live) => {
  const state = running(train("1", "king", "osgoode"));
  const moment = new Date(now.getTime() - ++day);
  const answers = { feed, active, upcoming: [] };
  vi.setSystemTime(Date.now() + 60_000);
  return otherWayFor(state, answers, moment);
};

beforeEach(() => {
  vi.useFakeTimers({ now: now.getTime() + 3_600_000 * ++day, toFake: ["Date"] });
  vi.mocked(timetable.pointOf).mockReturnValue({ lat: 43.6, lon: -79.4 });
  vi.mocked(timetable.minutesOnFoot).mockReturnValue(60);
  vi.mocked(timetable.directWays).mockReturnValue([way("97"), way("19")]);
  vi.mocked(timetable.getRoute).mockImplementation(
    async (id) =>
      ({
        route: { id, name: "", mode: "bus", color: "", textColor: "", tags: [] },
        paths: [{ directionId: 0, name: "Northbound", towards: "", stopIds: ["a", "b", "c"] }],
        stops: {},
      }) as unknown as RouteAnswer,
  );
  const due = (_: string, stopId: string) => new Date(at({ a: 0, b: 5, c: 11 }[stopId] ?? 0));
  vi.mocked(timetable.feedLookup).mockResolvedValue({
    due: (tripId: string, stopId: string) => (tripId === "97 2" ? due(tripId, stopId) : null),
  } as unknown as timetable.FeedLookup);
});

it("uses the live times, with the walk at the end", async () => {
  buses(
    trip("97", [
      ["a", 5],
      ["b", 9],
      ["c", 20],
    ]),
    trip("19", [
      ["a", 6],
      ["b", 9],
      ["c", 15],
    ]),
  );
  expect(await ask()).toEqual({
    routeId: "19",
    mode: "bus",
    from: { id: "a", name: "A St" },
    to: { id: "c", name: "C St" },
    walkBefore: 2,
    walkAfter: 1,
    departs: new Date(at(6)).toISOString(),
    arrives: new Date(at(16)).toISOString(),
  });
});

it("skips a route with a disruption on that stretch", async () => {
  buses(
    trip("97", [
      ["a", 5],
      ["b", 9],
      ["c", 20],
    ]),
    trip("19", [
      ["a", 6],
      ["b", 9],
      ["c", 15],
    ]),
  );
  const hit = (stopIds: string[]) => alert({ kind: "delay", routeIds: ["19"], stopIds });
  expect((await ask([hit(["b"])]))?.routeId).toBe("97");
  expect((await ask([hit(["elsewhere"])]))?.routeId).toBe("19");
  expect(await ask([hit([]), alert({ routeIds: ["97"] })])).toBeNull();
});

it("takes a last stop from the timetable, and leaves out a trip that turns off before it", async () => {
  buses(
    trip("97", [
      ["a", 5],
      ["b", 9],
    ]),
    trip("19", [
      ["a", 4],
      ["b", 8],
    ]),
  );
  expect(await ask()).toMatchObject({ routeId: "97", arrives: new Date(at(17)).toISOString() });
});

it("finds nothing when the alerts aren't live", async () => {
  buses(
    trip("97", [
      ["a", 5],
      ["b", 9],
      ["c", 20],
    ]),
  );
  expect(await ask([], stale)).toBeNull();
});

it("sees a disruption that starts while the search is kept", async () => {
  buses(
    trip("97", [
      ["a", 5],
      ["b", 9],
      ["c", 20],
    ]),
  );
  const state = running(train("1", "king", "osgoode"));
  const answer = (active: Alert[]) => otherWayFor(state, { feed: live, active, upcoming: [] }, now);
  expect((await answer([]))?.routeId).toBe("97");
  buses();
  expect((await answer([]))?.routeId).toBe("97");
  expect(await answer([alert({ routeIds: ["97"] })])).toBeNull();
});
