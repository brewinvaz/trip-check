import { lineOf } from "@/lib/lines";
import type { Alert } from "@/lib/types";

/** What tapping an alert opens: one page for the whole card, or a few routes to pick from. */
export interface Opens {
  card: { href: string; says: string } | null;
  routeIds: string[];
}

/** A line's trains have no "northbound" in the timetable, so only a bus or streetcar keeps its way. */
export const routeHref = (id: string, direction: string | null) =>
  direction && !lineOf(id)
    ? `/routes/${id}?direction=${encodeURIComponent(direction.toLowerCase())}`
    : `/routes/${id}`;

/** `here` is the page the alert is on, like "/routes/504". An alert never opens the page it is on. */
export function opensOf(
  { kind, routeIds, stationIds, direction }: Alert,
  here: string | undefined,
): Opens {
  const [station] = stationIds;
  const [only] = routeIds;
  if (kind === "access" && station) {
    const href = `/stations/${station}`;
    return { card: href === here ? null : { href, says: "Opens the station" }, routeIds: [] };
  }
  if (routeIds.length > 1) return { card: null, routeIds };
  if (!only || `/routes/${only}` === here) return { card: null, routeIds: [] };
  return {
    card: {
      href: routeHref(only, direction),
      says: lineOf(only) ? `Opens Line ${only}` : `Opens route ${only}`,
    },
    routeIds: [],
  };
}
