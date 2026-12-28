import { describe, expect, test } from "vitest";
import type { AlertData } from "@/lib/feeds/alert-rules";
import { byTime, joinAlerts, withoutCopies } from "@/lib/feeds/alerts";
import type { Entity } from "@/lib/feeds/gtfs";
import { momentOf, type OfficialAlert, readOfficial } from "@/lib/feeds/official-alerts";

const station = (id: string, name: string, lineIds = ["1"]) => ({ id, name, lineIds });
const data: AlertData = {
  routes: new Map([
    ["1", { mode: "subway" as const, tags: [] }],
    ["504", { mode: "streetcar" as const, tags: [] }],
    ["29", { mode: "bus" as const, tags: [] }],
    ["301", { mode: "streetcar" as const, tags: ["night" as const] }],
  ]),
  lines: new Map([["1", { stationIds: ["osgoode", "st-andrew", "union", "king", "queen"] }]]),
  stations: [
    station("osgoode", "Osgoode"),
    station("st-andrew", "St Andrew"),
    station("union", "Union"),
    station("king", "King"),
    station("queen", "Queen"),
  ],
};

const detour: OfficialAlert = {
  id: "83246",
  route: "504",
  activePeriod: { start: "2026-12-28T16:15:51.49Z", end: "0001-01-01T00:00:00Z" },
  stops: ["3940", "3888"],
  title: "Detour via Church St due to a collision.",
  headerText: "504 King: Detour via Church St due to a collision.",
  effect: "DETOUR",
  effectDesc: "Detour",
  direction: "Both ways",
};
const onBus = (text: string, ...routeIds: string[]): Entity => ({
  id: text,
  alert: {
    informedEntity: routeIds.map((routeId) => ({ routeId })),
    descriptionText: { translation: [{ text }] },
  },
});

describe("the service alerts", () => {
  test("reads a detour, with its stops and its Toronto start time", () => {
    expect(readOfficial(detour, data)).toMatchObject({
      id: "ttc:83246",
      kind: "detour",
      disruption: true,
      mode: "streetcar",
      routeIds: ["504"],
      stopIds: ["3940", "3888"],
      stationIds: [],
      direction: null,
      title: "Detour via Church St due to a collision",
      startsAt: "2026-12-28T21:15:00.000Z",
      endsAt: null,
    });
  });

  test("covers every station of a closure", () => {
    const alert = readOfficial(
      {
        id: "1",
        route: "1",
        title: "No subway service between St Andrew and Queen stations.",
        effect: "NO_SERVICE",
        stopStart: "St Andrew",
        stopEnd: "Queen",
        stops: ["14585", "14587"],
      },
      data,
    );
    expect(alert).toMatchObject({
      kind: "closure",
      disruption: true,
      stationIds: ["st-andrew", "union", "king", "queen"],
      stopIds: [],
    });
  });

  test("a slow zone is a note, though the feed calls it a delay", () => {
    const alert = readOfficial(
      {
        id: "2",
        route: "1",
        title: "Subway trains will move slower than usual northbound from Union to King stations.",
        effect: "SIGNIFICANT_DELAYS",
        effectDesc: "Reduced Speed Zone",
        stopStart: "Union",
        stopEnd: "King",
        direction: "Northbound To Finch",
      },
      data,
    );
    expect(alert).toMatchObject({
      kind: "slow_zone",
      disruption: false,
      direction: "Northbound",
      stationIds: ["union", "king"],
    });
  });

  test("an elevator belongs to its station, and its end is only a forecast", () => {
    const alert = readOfficial(
      {
        id: "3",
        route: "1,504,29",
        title: "Elevator 8Y8E out of service due to a technical problem.",
        headerText: "King: Elevator 8Y8E out of service due to a technical problem.",
        effect: "ACCESSIBILITY_ISSUE",
        activePeriod: { start: null, end: "2026-12-31T05:00:00Z" },
      },
      data,
    );
    expect(alert).toMatchObject({
      kind: "access",
      disruption: false,
      routeIds: ["1"],
      stationIds: ["king"],
      title: "King: elevator out of service due to a technical problem",
      endsAt: null,
    });
  });

  test("ignores items that say nothing, or that nothing is affected", () => {
    expect(readOfficial({ id: "4" }, data)).toBeNull();
    expect(readOfficial({ ...detour, effect: "NO_EFFECT" }, data)).toBeNull();
    const over = "504 King: Regular service has resumed.";
    expect(readOfficial({ ...detour, title: over }, data)).toBeNull();
    expect(joinAlerts([], [onBus(over, "504")], data, null)).toEqual([]);
  });

  test("the year 1 is no time at all", () => {
    expect(momentOf("0001-01-01T00:00:00Z")).toBeNull();
    expect(momentOf("2026-07-01T09:30:00Z")).toBe("2026-07-01T13:30:00.000Z");
  });
});

describe("joining the feeds", () => {
  const copy = onBus("504 King: Detour via Church St due to a collision.", "504");
  const line = onBus("Line 1 Yonge-University: Bypass at King Station.", "504", "29");
  const night = onBus("301 Queen: No service near Kipling Ave.", "301");

  test("one alert in both feeds is listed once, under both names", () => {
    const joined = joinAlerts([detour], [copy], data, null);
    expect(joined).toHaveLength(1);
    expect(joined[0]?.id).toBe("ttc:83246");
    const alone = joinAlerts(null, [copy], data, null);
    expect(joined[0]?.keys).toContain(alone[0]?.id);
  });

  test("a detour that only buses show may be over, so it is a note", () => {
    expect(joinAlerts([], [copy], data, null)).toMatchObject([
      {
        disruption: false,
        kind: "detour",
        title: "May be over: detour via Church St due to a collision",
      },
    ]);
    expect(joinAlerts([detour], [copy], data, null)).toMatchObject([{ disruption: true }]);
    expect(joinAlerts(null, [copy], data, null)).toMatchObject([{ disruption: true }]);
  });

  test("subway copies from the buses count only when the service alerts are missing", () => {
    expect(joinAlerts([], [line], data, null)).toEqual([]);
    expect(joinAlerts(null, [line], data, null)).toMatchObject([
      { kind: "bypass", routeIds: ["1"], stationIds: ["king"] },
    ]);
  });

  test("last night's alerts go once no night route is running", () => {
    expect(joinAlerts([], [night], data, new Set(["504"]))).toEqual([]);
    expect(joinAlerts([], [night], data, new Set(["301"]))).toHaveLength(1);
    expect(joinAlerts([], [night], data, null)).toHaveLength(1);
  });

  test("reminders for people on board aren't alerts", () => {
    expect(joinAlerts([], [onBus("Have proof of payment ready.", "29")], data, null)).toEqual([]);
  });

  test("the same slow zone filed three times is one", () => {
    const alerts = joinAlerts([detour, { ...detour, id: "9" }], null, data, null);
    expect(alerts).toHaveLength(1);
    expect(withoutCopies(alerts)[0]?.keys).toContain("ttc:9");
  });
});

test("splits what is on now from what is coming, and drops what is over", () => {
  const now = Date.parse("2026-12-28T21:00:00Z");
  const base = readOfficial({ ...detour, activePeriod: null }, data);
  if (!base) throw new Error("no alert");
  const { active, upcoming } = byTime(
    [
      { ...base, id: "over", endsAt: "2026-12-28T20:59:00Z" },
      { ...base, id: "note", disruption: false },
      { ...base, id: "on", startsAt: "2026-12-28T21:00:00Z" },
      { ...base, id: "later", startsAt: "2026-12-30T21:00:00Z" },
      { ...base, id: "soon", startsAt: "2026-12-29T21:00:00Z" },
    ],
    now,
  );
  expect(active.map(({ id }) => id)).toEqual(["on", "note"]);
  expect(upcoming.map(({ id }) => id)).toEqual(["soon", "later"]);
});
