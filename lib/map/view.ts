import type { LonLat } from "@/lib/types";

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface View {
  center: LonLat;
  zoom: number;
}

/** The app's wide layout starts here (64rem). */
const WIDE = 1024;

/** Wide enough to look at something between the panel and the colour key. */
const ROOMY = 1280;

/**
 * Room for what floats over the map: the rail and panel, or a phone's search and sheet. Something chosen
 * is kept clear of the colour key too.
 */
export function paddingFor(width: number, height: number, chosen: boolean): Padding {
  if (width >= WIDE) {
    const around = { top: 84, right: 84, bottom: 40, left: 572 };
    if (!chosen) return around;
    if (width >= ROOMY) return { ...around, right: 366 };
    return { ...around, bottom: Math.min(300, height * 0.4) };
  }
  const bottom = chosen ? Math.min(470, height * 0.53) : Math.min(200, height * 0.4);
  return { top: Math.min(170, height * 0.18), right: 24, bottom, left: 24 };
}

/** Downtown, where most of it happens. */
export const startView = (width: number): View =>
  width >= WIDE
    ? { center: [-79.392, 43.6605], zoom: 12.55 }
    : { center: [-79.389, 43.6625], zoom: 12.35 };

export type Box = [LonLat, LonLat];

export function boxAround(shapes: LonLat[][]): Box | null {
  const points = shapes.flat();
  if (!points.length) return null;
  const box: Box = [
    [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
    [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY],
  ];
  for (const [lon, lat] of points) {
    box[0] = [Math.min(box[0][0], lon), Math.min(box[0][1], lat)];
    box[1] = [Math.max(box[1][0], lon), Math.max(box[1][1], lat)];
  }
  return box;
}

/** Toronto and what is just outside it. */
export const LIMITS: Box = [
  [-80.05, 43.35],
  [-78.75, 44.1],
];

export const contains = ([[west, south], [east, north]]: Box, [lon, lat]: LonLat): boolean =>
  lon >= west && lon <= east && lat >= south && lat <= north;
