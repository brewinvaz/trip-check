import type { Mode, SearchAnswer } from "@/lib/types";
import { stationName } from "../places/stations";

export interface Result {
  kind: "route" | "station" | "stop";
  id: string;
  href: string;
  name: string;
  detail: string | null;
  routes: { id: string; mode: Mode }[];
}

export type Modes = Record<string, Mode>;

/** Stops only name their routes, so the colours come from the list of all routes. */
export const withModes = (ids: string[], modes: Modes) =>
  ids.map((id) => ({ id, mode: modes[id] ?? "bus" }));

/** One list to move through with the arrow keys: routes, then stations, then stops. */
export function resultsOf(answer: SearchAnswer, modes: Modes): Result[] {
  return [
    ...answer.routes.map(
      ({ id, name, mode, tags }): Result => ({
        kind: "route",
        id,
        href: `/routes/${encodeURIComponent(id)}`,
        name,
        detail: tags.includes("night") ? `Night ${mode}` : null,
        routes: [{ id, mode }],
      }),
    ),
    ...answer.stations.map(
      ({ id, name, lineIds }): Result => ({
        kind: "station",
        id,
        href: `/stations/${encodeURIComponent(id)}`,
        name: stationName(name),
        detail: null,
        routes: lineIds.map((line) => ({ id: line, mode: "subway" })),
      }),
    ),
    ...answer.stops.map(
      ({ id, name, routeIds }): Result => ({
        kind: "stop",
        id,
        href: `/stops/${encodeURIComponent(id)}`,
        name,
        detail: `Stop ${id}`,
        routes: withModes(routeIds, modes),
      }),
    ),
  ];
}

/** The next one to highlight. -1 is the box itself, and both ends lead back to it. */
export function moveTo(key: string, at: number, count: number): number {
  if (count === 0) return -1;
  if (key === "ArrowDown") return at + 1 >= count ? -1 : at + 1;
  if (key === "ArrowUp") return at < 0 ? count - 1 : at - 1;
  return at;
}
