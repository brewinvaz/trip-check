import type { LonLat } from "@/lib/types";
import { contains, LIMITS } from "./view";

type Param = string | string[] | undefined;

/**
 * To about 100 metres. The map can be centred on where a person is, and an address stays in the
 * browser's history and in shared links, so it never says exactly where.
 */
const round = (degrees: number): number => Math.round(degrees * 1e3) / 1e3;

export const middleAddress = ([lon, lat]: LonLat): string =>
  `/nearby?lat=${round(lat)}&lon=${round(lon)}`;

/** The point in an address: null when there is none, "outside" when the TTC can't be near it. */
export function middleIn({ lat, lon }: { lat?: Param; lon?: Param }): LonLat | "outside" | null {
  const [north, east] = [degreesIn(lat), degreesIn(lon)];
  if (north === null || east === null) return null;
  const at: LonLat = [round(east), round(north)];
  return contains(LIMITS, at) ? at : "outside";
}

function degreesIn(text: Param): number | null {
  if (typeof text !== "string" || !/^-?\d{1,3}(\.\d{1,20})?$/.test(text)) return null;
  return Number(text);
}

/** Moved by more than the rounding, so that looking again could give another answer. */
export const hasMoved = (from: LonLat, to: LonLat): boolean =>
  Math.abs(from[1] - to[1]) > 0.001 || Math.abs(from[0] - to[0]) > 0.001;
