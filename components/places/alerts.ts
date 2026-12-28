import type { Alert } from "@/lib/types";

export interface Here {
  routeIds: string[];
  stopIds: string[];
  stationIds: string[];
}

const share = (a: string[], b: string[]) => a.some((id) => b.includes(id));

/**
 * The alerts that matter at a stop or station: any that name it, and trouble anywhere on its routes.
 * A note about another place, such as an elevator two stations away, is left out.
 */
export function alertsHere(active: Alert[], here: Here): Alert[] {
  const named = (alert: Alert) =>
    share(alert.stopIds, here.stopIds) || share(alert.stationIds, here.stationIds);
  return active
    .filter((alert) => {
      if (named(alert)) return true;
      if (!share(alert.routeIds, here.routeIds)) return false;
      const elsewhere = alert.stopIds.length > 0 || alert.stationIds.length > 0;
      return alert.disruption || (alert.kind !== "access" && !elsewhere);
    })
    .sort(
      (a, b) => Number(b.disruption) - Number(a.disruption) || Number(named(b)) - Number(named(a)),
    );
}
