import { MINUTE } from "@/lib/time";
import type { Vehicle } from "@/lib/types";

export const nounFor = (mode: Vehicle["mode"]) => (mode === "streetcar" ? "streetcar" : "bus");

/** Older than this, a speed says little about now. Positions are often a minute old when they come. */
const FRESH = 1.5 * MINUTE;
/** A standing vehicle's GPS still drifts a little. */
const MOVING = 3;

/** "24 km/h" or "Stopped", or null when we don't know. */
export function speedWords(
  { speed, reportedAt }: Pick<Vehicle, "speed" | "reportedAt">,
  now: number,
): string | null {
  if (speed === null || now - Date.parse(reportedAt) > FRESH) return null;
  return speed < MOVING ? "Stopped" : `${speed} km/h`;
}
