import { expect, test } from "vitest";
import { lineStatuses } from "@/lib/feeds/line-status";
import { DOWN, statusAt } from "@/lib/feeds/status";
import type { Alert } from "@/lib/types";

const now = Date.parse("2026-12-28T21:00:00Z");
const live = statusAt(now, 1000, now);
const alert = (change: Partial<Alert>): Alert => ({
  id: "a",
  keys: ["a"],
  kind: "slow_zone",
  disruption: false,
  mode: "subway",
  routeIds: ["1"],
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "Slower trains northbound from Union to King",
  description: "",
  startsAt: null,
  endsAt: null,
  ...change,
});
const closure = alert({
  kind: "closure",
  disruption: true,
  title: "No service between St Clair and Bloor-Yonge. Shuttle buses are running",
});

test("lists the five lines in order, normal when nothing is wrong", () => {
  const lines = lineStatuses({ feed: live, active: [] });
  expect(lines.map(({ lineId }) => lineId)).toEqual(["1", "2", "4", "5", "6"]);
  expect(new Set(lines.map(({ state }) => state))).toEqual(new Set(["normal"]));
});

test("a disruption beats a slow zone, and gives its reason in one sentence", () => {
  const [one] = lineStatuses({ feed: live, active: [alert({}), closure] });
  expect(one).toEqual({
    lineId: "1",
    state: "disrupted",
    reason: "No service between St Clair and Bloor-Yonge",
  });
});

test("counts slow zones when there is more than one", () => {
  const [one] = lineStatuses({ feed: live, active: [alert({})] });
  expect(one?.reason).toBe("Slower trains northbound from Union to King");
  const [many] = lineStatuses({ feed: live, active: [alert({}), alert({ id: "b" })] });
  expect(many).toMatchObject({ state: "slow_zones", reason: "Slower trains in 2 places" });
});

test("an elevator doesn't change the line", () => {
  const [one] = lineStatuses({ feed: live, active: [alert({ kind: "access" })] });
  expect(one?.state).toBe("normal");
});

test("a missing or old feed never shows as normal, but known trouble still shows", () => {
  expect(lineStatuses({ feed: DOWN, active: [] })[0]?.state).toBe("unknown");
  expect(lineStatuses({ feed: { ...live, state: "stale" }, active: [alert({})] })[0]?.state).toBe(
    "unknown",
  );
  expect(lineStatuses({ feed: DOWN, active: [closure] })[0]?.state).toBe("disrupted");
});
