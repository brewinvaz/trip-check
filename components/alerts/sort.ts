import type { Alert, AlertKind, AlertsAnswer, Mode } from "@/lib/types";

const WORST_FIRST: AlertKind[] = [
  "closure",
  "bypass",
  "detour",
  "delay",
  "slow_zone",
  "access",
  "other",
];
const MODES: (Mode | null)[] = ["subway", "streetcar", "bus", null];

/** Splits the alerts into the parts of the screen, worst first. Elevators have a screen of their own. */
export function sortAlerts({ active, upcoming }: AlertsAnswer, filter: Mode | "all") {
  // An alert that doesn't say what it is about might matter to anyone, so every filter keeps it.
  const wanted = (alert: Alert) =>
    alert.kind !== "access" && (filter === "all" || alert.mode === null || alert.mode === filter);
  const now = active
    .filter(wanted)
    .sort(
      (a, b) =>
        MODES.indexOf(a.mode) - MODES.indexOf(b.mode) ||
        WORST_FIRST.indexOf(a.kind) - WORST_FIRST.indexOf(b.kind),
    );
  return {
    disruptions: now.filter((alert) => alert.disruption),
    slowZones: now.filter((alert) => alert.kind === "slow_zone"),
    notices: now.filter((alert) => !alert.disruption && alert.kind !== "slow_zone"),
    upcoming: upcoming
      .filter(wanted)
      .sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? "")),
  };
}
