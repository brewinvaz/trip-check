import type { NearbyAnswer } from "@/lib/types";
import { type Modes, type Result, withModes } from "../search/results";
import { stationName } from "./stations";

/** Streets bend, so a walk is about a quarter longer than the straight line, at 80 m a minute. */
export const walkMinutes = (metres: number) => Math.max(1, Math.round((metres * 1.25) / 80));

export type Near = Result & { metres: number };

/** Stations and stops in one list, the closest first. A stop inside a listed station is left to it. */
export function nearResults(answer: NearbyAnswer, modes: Modes): Near[] {
  const listed = new Set(answer.stations.map(({ station }) => station.id));
  const stations = answer.stations.map(
    ({ station, metres }): Near => ({
      kind: "station",
      id: station.id,
      href: `/stations/${encodeURIComponent(station.id)}`,
      name: stationName(station.name),
      detail: null,
      routes: station.lineIds.map((id) => ({ id, mode: "subway" })),
      metres,
    }),
  );
  const stops = answer.stops
    .filter(({ stop }) => !(stop.stationId && listed.has(stop.stationId)))
    .map(
      ({ stop, metres }): Near => ({
        kind: "stop",
        id: stop.id,
        href: `/stops/${encodeURIComponent(stop.id)}`,
        name: stop.name,
        detail: null,
        routes: withModes(stop.routeIds, modes),
        metres,
      }),
    );
  return [...stations, ...stops].sort((a, b) => a.metres - b.metres);
}

/** What to say when the browser gives no location, by its error code. */
export function whyNoLocation(code: number): string {
  if (code === 1)
    return "Your browser is keeping your location private. Allow it for this site in your browser's settings, or search for a stop instead.";
  if (code === 3)
    return "Finding your location took too long. Try again, or search for a stop instead.";
  return "Your device can't tell where it is right now. Try again outside or near a window, or search for a stop instead.";
}
