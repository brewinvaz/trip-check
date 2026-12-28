import { describe, expect, it } from "vitest";
import { sortAlerts } from "@/components/alerts/sort";
import type { Alert, AlertKind, Mode } from "@/lib/types";

const alert = (id: string, kind: AlertKind, mode: Mode | null, startsAt: string | null = null) =>
  ({
    id,
    kind,
    mode,
    startsAt,
    disruption: !["slow_zone", "access", "other"].includes(kind),
  }) as Alert;
const ids = (alerts: Alert[]) => alerts.map(({ id }) => id);

const answer = {
  feed: { state: "live" as const, updatedAt: null },
  active: [
    alert("bus-delay", "delay", "bus"),
    alert("elevator", "access", "subway"),
    alert("slow", "slow_zone", "subway"),
    alert("detour", "detour", "subway"),
    alert("closure", "closure", "subway"),
    alert("everyone", "other", null),
  ],
  upcoming: [
    alert("later", "closure", "subway", "2026-12-30T00:00:00Z"),
    alert("sooner", "closure", "bus", "2026-12-29T00:00:00Z"),
  ],
};

describe("the alerts screen", () => {
  it("puts the subway and the worst first, and leaves elevators out", () => {
    const { disruptions, slowZones, notices, upcoming } = sortAlerts(answer, "all");
    expect(ids(disruptions)).toEqual(["closure", "detour", "bus-delay"]);
    expect(ids(slowZones)).toEqual(["slow"]);
    expect(ids(notices)).toEqual(["everyone"]);
    expect(ids(upcoming)).toEqual(["sooner", "later"]);
  });

  it("filters, but keeps an alert that could be about anything", () => {
    const { disruptions, slowZones, notices, upcoming } = sortAlerts(answer, "bus");
    expect(ids(disruptions)).toEqual(["bus-delay"]);
    expect(slowZones).toEqual([]);
    expect(ids(notices)).toEqual(["everyone"]);
    expect(ids(upcoming)).toEqual(["sooner"]);
  });
});
