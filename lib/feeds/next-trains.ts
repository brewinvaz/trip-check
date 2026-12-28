import type { FeedStatus } from "@/lib/types";
import { statusAt } from "./status";

/**
 * The next-train service allows about 20 requests a minute. A wide window always has the map open, so
 * the map leaves enough of them to look at two big stations in a minute.
 */
const LIMIT = 20;
const MAP_LIMIT = 12;
const MINUTE = 60_000;

/** "people" is for someone at a station's screen or on a commute, who comes before the map. */
export type Asker = "people" | "map";

export interface Request {
  at: number;
  asker: Asker;
}

/** The requests of the last minute with one more, or null when there is no room for it. */
export function spend(requests: Request[], asker: Asker, now: number): Request[] | null {
  const recent = requests.filter(({ at }) => now - at < MINUTE);
  const byMap = recent.filter((request) => request.asker === "map").length;
  if (recent.length >= LIMIT || (asker === "map" && byMap >= MAP_LIMIT)) return null;
  return [...recent, { at: now, asker }];
}

/** Reads `[{ "nextTrains": "4, 4, 9" }]`. An empty list is a real answer: no train is coming. */
export function readNextTrains(body: unknown): number[] {
  if (!Array.isArray(body)) throw new Error("not a list");
  const [platform] = body as ({ nextTrains?: unknown } | undefined)[];
  const minutes = String(platform?.nextTrains ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number);
  // It repeats a minute at times, and two trains can't come that close together.
  return [...new Set(minutes)].sort((a, b) => a - b);
}

/** The same trains `age` milliseconds later. Those that must have left are gone. */
export const later = (minutes: number[], age: number): number[] =>
  minutes.map((minute) => Math.round(minute - age / MINUTE)).filter((minute) => minute >= 0);

/**
 * How the service is doing, by when it last answered and last failed (0 for never). Nobody may have
 * asked for a while, and then its answers are just old.
 */
export function serviceStatus(
  answered: number,
  failed: number,
  maxAge: number,
  now: number,
): FeedStatus {
  const status = statusAt(answered, maxAge, now);
  if (failed > answered) return { ...status, state: "down" };
  return answered ? status : { state: "stale", updatedAt: null };
}
