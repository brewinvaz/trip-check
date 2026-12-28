import { describe, expect, test } from "vitest";
import type { Disruption } from "@/lib/server/check";
import {
  clearMessage,
  disruptionMessage,
  endings,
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
  steps: [],
};
const detour: Disruption = {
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
  effect: "slower",
  reason: "504: Detour via Queen St",
};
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
  test("the message names the commute, how bad it is and the route", () => {
    expect(disruptionMessage(hit())).toEqual({
      title: "Work: may be slower",
      body: "504: Detour via Queen St",
      path: "/commutes/work",
      tag: "a1",
    });
    const closed: Disruption = { ...detour, effect: "disrupted", reason: "Line 1: No service" };
    expect(disruptionMessage(hit(closed)).title).toBe("Work: disrupted");
  });
});

test("long words are cut at a space", () => {
  const reason = `504: ${"Detour via Queen St ".repeat(12)}`;
  const { body } = disruptionMessage(hit({ ...detour, reason }));
  expect(body.length).toBeLessThanOrEqual(151);
  expect(body).toMatch(/(Detour|via|Queen|St)…$/);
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
