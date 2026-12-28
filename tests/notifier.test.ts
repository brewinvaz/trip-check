import { describe, expect, test } from "vitest";
import type { Disruption } from "@/lib/server/check";
import {
  clearMessage,
  disruptionMessage,
  endings,
  hasTime,
  isTimeToGo,
  newHits,
  reminderMessage,
  type Told,
  wantsReminder,
} from "@/lib/server/notifier-rules";
import type { Alert, Commute, Verdict } from "@/lib/types";

const work: Commute = {
  remind: false,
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
  over: false,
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
  test("again when it comes back after it was over, as on another day", () => {
    const over = told({ over: true, missed: 3 });
    expect(newHits([hit()], [over])).toHaveLength(1);
    expect(newHits([hit({ ...detour, id: "a2", keys: ["a2", "web-1"] })], [over])).toHaveLength(1);
    expect(newHits([hit()], [over, told({ alertId: "a2", keys: ["web-1"] })])).toEqual([]);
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

describe("time to go", () => {
  // Monday the 28th, in winter.
  const at = (time: string, day = "2026-12-28") => new Date(`${day}T${time}:00-05:00`);
  const reminded = { ...work, remind: true };
  const by = (time: string, rest = {}) => ({
    leaveBy: { at: at(time).toISOString(), about: false, late: false, text: "", ...rest },
  });
  const verdict = (rest: Partial<Verdict> = {}) => ({
    level: "ok" as const,
    startsAt: at("08:00").toISOString(),
    rides: [],
    ...by("07:42"),
    ...rest,
  });
  const ride = (routeId: string, mode: "bus" | "subway", trouble: "slower" | null) => ({
    step: { kind: "ride" as const, routeId, mode, directionId: 0 as const, fromId: "1", toId: "2" },
    fromName: "",
    toName: "",
    towards: "",
    minutes: null,
    next: [],
    every: null,
    trouble,
  });

  test("only for a commute that asks, on its days, once a day", () => {
    expect(wantsReminder(reminded, [], at("07:30"))).toBe(true);
    expect(wantsReminder(work, [], at("07:30"))).toBe(false);
    expect(wantsReminder(reminded, ["2026-12-28"], at("07:30"))).toBe(false);
    expect(wantsReminder(reminded, ["2026-12-28"], at("07:30", "2026-12-29"))).toBe(true);
    expect(wantsReminder(reminded, [], at("07:30", "2026-12-27"))).toBe(false);
  });
  test("a trip that began before midnight keeps its day", () => {
    const night = { ...reminded, days: [1], start: "23:55", end: "00:50" };
    expect(wantsReminder(night, ["2026-12-28"], at("00:05", "2026-12-29"))).toBe(false);
  });
  test("from 10 minutes before, and not earlier", () => {
    expect(isTimeToGo(verdict(), at("07:31"), true)).toBe(false);
    expect(isTimeToGo(verdict(), at("07:32"), true)).toBe(true);
    expect(isTimeToGo(verdict(), at("07:42"), true)).toBe(true);
  });
  test("a delay brings it forward", () => {
    expect(isTimeToGo(verdict(by("07:36")), at("07:30"), true)).toBe(true);
  });
  test("too late is only for someone who had time a moment ago", () => {
    const late = verdict({ level: "slower", ...by("07:35", { late: true }) });
    expect(hasTime(verdict(), at("07:30"))).toBe(true);
    expect(hasTime(late, at("07:35"))).toBe(false);
    expect(isTimeToGo(late, at("07:35"), true)).toBe(true);
    expect(isTimeToGo(late, at("07:35"), false)).toBe(false);
    expect(reminderMessage(reminded, late, at("07:35"))).toMatchObject({
      title: "Work: leave now",
      body: "You may arrive late. Slower than usual.",
    });
  });
  test("never while the trip is disrupted, isn't running or can't be checked", () => {
    for (const level of ["disrupted", "not_running", "unknown"] as const) {
      expect(isTimeToGo(verdict({ level }), at("07:35"), true)).toBe(false);
      expect(hasTime(verdict({ level }), at("07:35"))).toBe(false);
    }
  });
  test("a trip that can't be timed goes by the time they leave at", () => {
    const untimed = verdict({ leaveBy: null });
    expect(isTimeToGo(untimed, at("07:35"), true)).toBe(false);
    expect(isTimeToGo(untimed, at("07:50"), true)).toBe(true);
    expect(isTimeToGo(untimed, at("08:05"), true)).toBe(false);
    expect(reminderMessage(reminded, untimed, at("07:50")).title).toBe("Work: leave at 8:00");
  });
  test("it says when, and how the trip looks", () => {
    expect(reminderMessage(reminded, verdict(), at("07:32"))).toEqual({
      title: "Work: leave by 7:42",
      body: "Your trip looks okay.",
      path: "/commutes/work",
      tag: "leave-work",
      minutes: 10,
    });
    const rides = [
      ride("504", "bus", "slower"),
      ride("29", "bus", null),
      ride("1", "subway", "slower"),
    ];
    const slower = verdict({ level: "slower", rides, ...by("07:36", { about: true }) });
    expect(reminderMessage(reminded, slower, at("07:30"))).toMatchObject({
      title: "Work: leave by about 7:36",
      body: "Slower than usual on the 504 and Line 1.",
    });
  });
});
