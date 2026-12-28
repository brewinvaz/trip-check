import { describe, expect, test } from "vitest";
import {
  clearMessage,
  disruptionMessage,
  endings,
  isWatched,
  newHits,
  type Told,
} from "@/lib/server/notifier-rules";
import type { Alert, Commute } from "@/lib/types";

const work: Commute = {
  id: "work",
  name: "Work",
  days: [1, 2, 3, 4, 5],
  start: "08:00",
  end: "09:00",
  steps: [
    { kind: "ride", routeId: "504", mode: "streetcar", directionId: 0, fromId: "1", toId: "2" },
    { kind: "ride", routeId: "1", mode: "subway", directionId: 1, fromId: "king", toId: "union" },
  ],
};
const detour: Alert = {
  id: "a1",
  keys: ["a1", "web-1"],
  kind: "detour",
  disruption: true,
  mode: "streetcar",
  routeIds: ["504"],
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "Detour via Queen St",
  description: "",
  startsAt: null,
  endsAt: null,
};
/** A Toronto time in the week of Monday, December 28. */
const at = (day: number, time: string) => new Date(`2026-12-${day}T${time}:00-05:00`);
const hit = (alert = detour, commute = work, userId = "ann") => ({ userId, commute, alert });
const told = (rest: Partial<Told> = {}): Told => ({
  userId: "ann",
  alertId: "a1",
  commuteId: "work",
  title: "504: Detour via Queen St",
  keys: ["a1", "web-1"],
  missed: 0,
  ...rest,
});

describe("when a commute is watched", () => {
  test("from an hour before it starts until it ends", () => {
    expect(isWatched(work, at(28, "06:59"))).toBe(false);
    expect(isWatched(work, at(28, "07:00"))).toBe(true);
    expect(isWatched(work, at(28, "08:59"))).toBe(true);
    expect(isWatched(work, at(28, "09:00"))).toBe(false);
  });
  test("only on its days", () => {
    expect(isWatched({ ...work, days: [2] }, at(28, "08:00"))).toBe(false);
    expect(isWatched({ ...work, days: [2] }, at(29, "08:00"))).toBe(true);
  });
  test("past midnight, on the day it started", () => {
    const late = { ...work, days: [1], start: "23:30", end: "00:45" };
    expect(isWatched(late, at(28, "22:30"))).toBe(true);
    expect(isWatched(late, at(29, "00:44"))).toBe(true);
    expect(isWatched(late, at(29, "00:45"))).toBe(false);
    expect(isWatched(late, at(28, "00:10"))).toBe(false);
  });
  test("from the evening before, when it starts just after midnight", () => {
    const early = { ...work, days: [2], start: "00:20", end: "01:00" };
    expect(isWatched(early, at(28, "23:20"))).toBe(true);
    expect(isWatched(early, at(28, "23:19"))).toBe(false);
    expect(isWatched(early, at(29, "23:30"))).toBe(false);
  });
  test("by the clock on the wall when the hour changes", () => {
    const sunday = { ...work, days: [7] };
    expect(isWatched(sunday, new Date("2026-03-08T11:00:00Z"))).toBe(true);
    expect(isWatched(sunday, new Date("2026-03-08T10:59:00Z"))).toBe(false);
  });
});

describe("who is told about a disruption", () => {
  test("each person once, also when it hits two of their commutes", () => {
    const home = { ...work, id: "home" };
    const due = newHits([hit(), hit(detour, home), hit(detour, work, "bo")], []);
    expect(due.map(({ userId, commute }) => `${userId} ${commute.id}`)).toEqual([
      "ann work",
      "bo work",
    ]);
  });
  test("nobody again, whichever name the alert goes by", () => {
    expect(newHits([hit()], [told({ keys: ["web-1"] })])).toEqual([]);
    expect(newHits([hit()], [told({ userId: "bo" })])).toHaveLength(1);
    expect(newHits([hit({ ...detour, id: "a2", keys: ["a2"] })], [told()])).toHaveLength(1);
  });
  test("the message names the commute, the route and what is wrong", () => {
    expect(disruptionMessage(hit())).toEqual({
      title: "Work: detour",
      body: "504: Detour via Queen St",
      path: "/commutes/work",
      tag: "a1",
    });
    const closed: Alert = { ...detour, kind: "closure", routeIds: ["1"], title: "No service" };
    expect(disruptionMessage(hit(closed))).toMatchObject({
      title: "Work: no service",
      body: "Line 1: No service",
    });
  });
});

describe("the all clear", () => {
  const next = (one: Told, alerts: Alert[], on = true) => {
    const [ending] = endings([one], alerts, () => on);
    return [ending?.next, ending?.missed];
  };
  test("comes at the third good check in a row without the alert", () => {
    expect(next(told(), [])).toEqual(["wait", 1]);
    expect(next(told({ missed: 1 }), [])).toEqual(["wait", 2]);
    expect(next(told({ missed: 2 }), [])).toEqual(["tell", 3]);
  });
  test("starts counting again when the alert is back, under any name", () => {
    expect(next(told({ missed: 2 }), [{ ...detour, id: "x", keys: ["web-1"] }])).toEqual([
      "wait",
      0,
    ]);
  });
  test("isn't sent when the commute is over", () => {
    expect(next(told({ missed: 2 }), [], false)).toEqual(["close", 3]);
  });
  test("takes the place of the first message", () => {
    expect(clearMessage(told(), "Work")).toMatchObject({ title: "Work: all clear", tag: "a1" });
  });
});
