import type { Alert } from "@/lib/types";
import { type AlertData, unique } from "./alert-rules";
import { readBusAlert } from "./bus-alerts";
import type { Entity } from "./gtfs";
import { type OfficialAlert, readOfficial } from "./official-alerts";

/** Alerts that share a key are the same one. The first keeps its details. */
export function withoutCopies(alerts: Alert[]): Alert[] {
  const kept: Alert[] = [];
  for (const alert of alerts) {
    const same = kept.findIndex(({ keys }) => keys.some((key) => alert.keys.includes(key)));
    const first = kept[same];
    if (!first) {
      kept.push(alert);
      continue;
    }
    kept[same] = {
      ...first,
      keys: unique([...first.keys, ...alert.keys]),
      routeIds: unique([...first.routeIds, ...alert.routeIds]),
    };
  }
  return kept;
}

/**
 * Joins the two feeds. Null means that a feed isn't live. The service alerts know more about the subway
 * and elevators, and the copies that buses show can stay up for hours after it is over. So while the
 * service alerts are live, one that only buses show is a note.
 * `running` holds the routes with trips on the road, or null when that isn't known.
 */
export function joinAlerts(
  official: OfficialAlert[] | null,
  onBuses: Entity[] | null,
  data: AlertData,
  running: ReadonlySet<string> | null,
): Alert[] {
  const first = (official ?? []).flatMap((source) => readOfficial(source, data) ?? []);
  const second = (onBuses ?? [])
    .flatMap((entity) => readBusAlert(entity, data) ?? [])
    .filter((alert) => alert.kind !== "access" && (!official || alert.mode !== "subway"))
    .filter((alert) => !lastNights(alert, data, running));
  const joined = withoutCopies([...first, ...second]);
  if (!official) return joined;
  const confirmed = new Set(first.map(({ id }) => id));
  return joined.map((alert) =>
    alert.disruption && !confirmed.has(alert.id) ? mayBeOver(alert) : alert,
  );
}

const mayBeOver = (alert: Alert): Alert => ({
  ...alert,
  disruption: false,
  title: `May be over: ${alert.title.charAt(0).toLowerCase()}${alert.title.slice(1)}`,
});

/** Buses still show last night's alerts at noon, when no night route is running. */
function lastNights(alert: Alert, { routes }: AlertData, running: ReadonlySet<string> | null) {
  return (
    running !== null &&
    alert.routeIds.length > 0 &&
    alert.routeIds.every((id) => routes.get(id)?.tags.includes("night") && !running.has(id))
  );
}

/** Alerts that are over are in neither list. Disruptions come first. */
export function byTime(alerts: Alert[], now: number): { active: Alert[]; upcoming: Alert[] } {
  const left = alerts.filter(({ endsAt }) => !endsAt || Date.parse(endsAt) > now);
  const started = ({ startsAt }: Alert) => !startsAt || Date.parse(startsAt) <= now;
  return {
    active: left.filter(started).sort((a, b) => Number(b.disruption) - Number(a.disruption)),
    upcoming: left
      .filter((alert) => !started(alert))
      .sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? "")),
  };
}
