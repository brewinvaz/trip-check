import { describe, expect, it } from "vitest";
import { alertsHere } from "@/components/places/alerts";
import {
  clockOrDay,
  firstScheduled,
  groupArrivals,
  isOvernight,
  quietReason,
  stillComing,
} from "@/components/places/arrivals";
import type { Alert, Arrival } from "@/lib/types";

const noon = Date.parse("2026-12-28T17:00:00Z");
const inMinutes = (n: number, from = noon) => new Date(from + n * 60_000).toISOString();
const arrival = (routeId: string, minutes: number, more: Partial<Arrival> = {}): Arrival => ({
  routeId,
  mode: "streetcar",
  towards: "Broadview Station",
  directionId: 0,
  tripId: `${routeId}-${minutes}`,
  vehicleId: null,
  at: inMinutes(minutes),
  crowding: null,
  lateness: null,
  ...more,
});
const alert = (more: Partial<Alert>): Alert => ({
  id: "1",
  keys: [],
  kind: "delay",
  disruption: true,
  mode: null,
  routeIds: [],
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "",
  description: "",
  startsAt: null,
  endsAt: null,
  ...more,
});

describe("arrivals at a stop", () => {
  it("puts branches of a route together and the soonest group first", () => {
    const groups = groupArrivals([
      arrival("504", 9),
      arrival("503", 5),
      arrival("504", 2, { towards: "Distillery" }),
      arrival("504", 3, { directionId: 1 }),
    ]);
    expect(groups.map(({ key }) => key)).toEqual(["504:0", "504:1", "503:0"]);
    expect(groups[0]?.arrivals.map(({ towards }) => towards)).toEqual([
      "Distillery",
      "Broadview Station",
    ]);
  });

  it("keeps a cancelled one in its place, without taking one from those that are coming", () => {
    const [group] = groupArrivals(
      [arrival("504", 2), arrival("504", 9), arrival("504", 16), arrival("504", 23)],
      3,
      [arrival("504", 5), arrival("504", 20)],
    );
    expect(group?.arrivals.map(({ at, cancelled }) => [at, cancelled])).toEqual([
      [inMinutes(2), undefined],
      [inMinutes(5), true],
      [inMinutes(9), undefined],
      [inMinutes(16), undefined],
    ]);
  });

  it("drops one that has left", () => {
    expect(stillComing([arrival("504", -2), arrival("504", 1)], noon)).toHaveLength(1);
  });
});

describe("why nothing is coming", () => {
  const at = (minutes: number, from = noon) => [
    { routeId: "72", towards: "Union Station", times: [inMinutes(minutes, from)] },
  ];
  const night = Date.parse("2026-12-28T08:00:00Z");

  it("tells a stop with no live times from one with a long wait", () => {
    expect(quietReason(at(12), noon).kind).toBe("no-live");
    expect(quietReason(at(90), noon)).toMatchObject({ kind: "later", first: { routeId: "72" } });
    expect(quietReason([], noon)).toEqual({ kind: "nothing", first: null });
  });

  it("knows the night, unless a night bus is due", () => {
    expect(isOvernight(night)).toBe(true);
    expect(isOvernight(noon)).toBe(false);
    expect(quietReason(at(150, night), night).kind).toBe("overnight");
    expect(quietReason(at(10, night), night).kind).toBe("no-live");
  });

  it("finds the first departure of any route, after now", () => {
    const paper = [
      { routeId: "72", towards: "", times: [inMinutes(-3), inMinutes(40)] },
      { routeId: "81", towards: "", times: [inMinutes(25)] },
    ];
    expect(firstScheduled(paper, noon)?.routeId).toBe("81");
    expect(firstScheduled([], noon)).toBeUndefined();
  });

  it("adds the day to a time that is far off", () => {
    expect(clockOrDay(inMinutes(60), noon)).toBe("1:00 pm");
    expect(clockOrDay(inMinutes(1440 * 2), noon)).toBe("Wednesday, 12:00 pm");
  });
});

describe("alerts at a place", () => {
  const here = { routeIds: ["1", "25"], stopIds: ["9"], stationIds: ["eglinton"] };

  it("keeps trouble on its routes and anything that names it", () => {
    const slow = alert({ id: "2", kind: "slow_zone", disruption: false, stationIds: ["eglinton"] });
    const closed = alert({ id: "3", kind: "closure", routeIds: ["1"], stationIds: ["union"] });
    expect(alertsHere([slow, closed], here).map(({ id }) => id)).toEqual(["3", "2"]);
  });

  it("leaves out other routes, and notes about other places", () => {
    const lift = alert({
      kind: "access",
      disruption: false,
      routeIds: ["1"],
      stationIds: ["king"],
    });
    expect(alertsHere([lift, alert({ routeIds: ["504"] })], here)).toEqual([]);
  });
});
