import type { Alert, AlertsAnswer, Station } from "@/lib/types";

export type StepFree = "yes" | "no" | "elevator_out" | "unknown";

const isElevator = ({ title }: Pick<Alert, "title">) => /\belevators?\b/i.test(title);

export interface Outage {
  id: string;
  stationId: string | null;
  /** "Christie" */
  station: string;
  elevator: boolean;
  /** "Between the street and the platform while we do maintenance" */
  detail: string;
  alert: Alert;
}

/** The elevators and escalators that are out, elevators first, by station. */
export function outagesOf(active: Alert[], names: Record<string, string>): Outage[] {
  return active
    .filter(({ kind }) => kind === "access")
    .map((alert) => {
      const stationId = alert.stationIds[0] ?? null;
      const colon = alert.title.indexOf(": ");
      const said = colon < 0 ? null : alert.title.slice(0, colon);
      const rest = colon < 0 ? alert.title : alert.title.slice(colon + 2);
      const detail = rest.replace(/^(elevator|escalator)s?\s+out of service\s*/i, "");
      return {
        id: alert.id,
        stationId,
        station: (stationId && names[stationId]) || said || "The TTC",
        elevator: isElevator(alert),
        detail: detail.charAt(0).toUpperCase() + detail.slice(1),
        alert,
      };
    })
    .sort(
      (a, b) =>
        Number(b.elevator) - Number(a.elevator) || a.station.localeCompare(b.station, "en-CA"),
    );
}

/**
 * Whether someone who can't use stairs can count on a station today. It is only "yes" when every
 * platform has a step-free way in, the alerts are live and none of them is about an elevator there.
 */
export function stepFreeAt(
  { id, platforms }: Pick<Station, "id" | "platforms">,
  alerts: AlertsAnswer | null,
): StepFree {
  if (platforms.some(({ stepFree }) => stepFree === false)) return "no";
  if (!platforms.length || platforms.some(({ stepFree }) => stepFree === null)) return "unknown";
  if (alerts?.feed.state !== "live") return "unknown";
  const out = alerts.active.some(
    (alert) => alert.kind === "access" && isElevator(alert) && alert.stationIds.includes(id),
  );
  return out ? "elevator_out" : "yes";
}
