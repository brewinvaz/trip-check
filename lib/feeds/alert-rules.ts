import { createHash } from "node:crypto";
import type { AlertKind, Line, Mode, Route, Station } from "@/lib/types";
import { plain } from "./alert-text";

/** What the alerts are matched with. */
export interface AlertData {
  routes: ReadonlyMap<string, Pick<Route, "mode" | "tags">>;
  lines: ReadonlyMap<string, Pick<Line, "stationIds">>;
  stations: Pick<Station, "id" | "name" | "lineIds">[];
}

/** Slow zones, elevators and the rest are only notes. */
const DISRUPTIONS: AlertKind[] = ["closure", "bypass", "detour", "delay"];
export const isDisruption = (kind: AlertKind) => DISRUPTIONS.includes(kind);

/** The two feeds have no id in common, but they use the same words. */
export function wordsKey(about: string, text: string): string {
  const words = plain(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return `words:${createHash("sha256").update(`${about}|${words}`).digest("hex").slice(0, 16)}`;
}

export const modeOf = (routeIds: string[], { routes }: Pick<AlertData, "routes">): Mode | null =>
  routes.get(routeIds[0] ?? "")?.mode ?? null;

export const unique = (values: string[]): string[] => [...new Set(values)];
