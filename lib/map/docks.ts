import type { Feature, Point } from "geojson";
import type { Dock } from "@/lib/types";
import { type MapTheme, PALETTES } from "./colors";
import { canvas, picture } from "./icons";
import { pointShape } from "./shapes";

/** The ring fills in this many steps. */
const STEPS = 12;
const RADIUS = 9.5;

/** How much of the ring is filled. Only an empty dock has an empty ring, and only a full one a full ring. */
export function ringStep(bikes: number, docks: number): number {
  const spaces = bikes + docks;
  if (!spaces || !bikes) return 0;
  if (!docks) return STEPS;
  return Math.min(STEPS - 1, Math.max(1, Math.round((bikes / spaces) * STEPS)));
}

const ringName = (step: number) => `dock ${step}`;

export const dockShapes = (docks: Dock[]): Feature<Point>[] =>
  docks.map(({ id, lon, lat, bikes, docks: free }) =>
    pointShape([lon, lat], { id, bikes, icon: ringName(ringStep(bikes, free)) }),
  );

export function dockPictures(theme: MapTheme): Map<string, ImageData> {
  const { halo, teal, ground, area } = PALETTES[theme];
  const pictures = new Map<string, ImageData>();
  for (let step = 0; step <= STEPS; step++) {
    const pen = canvas();
    const ring = (from: number, to: number, colour: string, width: number) => {
      pen.beginPath();
      pen.arc(0, 0, RADIUS, from, to);
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.stroke();
    };
    pen.beginPath();
    pen.arc(0, 0, RADIUS, 0, Math.PI * 2);
    pen.fillStyle = ground;
    pen.fill();
    ring(0, Math.PI * 2, halo, 6);
    ring(0, Math.PI * 2, `${area}66`, 3.4);
    const top = -Math.PI / 2;
    if (step) ring(top, top + (step / STEPS) * Math.PI * 2, teal, 3.4);
    pictures.set(ringName(step), picture(pen));
  }
  return pictures;
}
