import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { LonLat, Network, Train, Vehicle } from "@/lib/types";
import { type ColourBy, lineTone, type Tone, toneOf } from "./colors";
import type { Placed } from "./fleet";

export const collect = <F extends Feature>(features: F[]) =>
  ({ type: "FeatureCollection", features }) satisfies FeatureCollection;

export type Kind = "bus" | "car" | "line";

export const lineShape = (
  coordinates: LonLat[],
  properties: Record<string, string | number | boolean>,
): Feature<LineString> => ({
  type: "Feature",
  properties,
  geometry: { type: "LineString", coordinates },
});

export const pointShape = (
  coordinates: LonLat,
  properties: Record<string, string | number | boolean>,
): Feature<Point> => ({ type: "Feature", properties, geometry: { type: "Point", coordinates } });

export function routeShapes(network: Network): Feature<LineString>[] {
  const streets = network.routes.flatMap(({ id, mode, shapes }) =>
    shapes.map((shape) => lineShape(shape, { id, kind: mode === "streetcar" ? "car" : "bus" })),
  );
  const lines = network.lines.map(({ id, shape }) => lineShape(shape, { id, kind: "line" }));
  return [...streets, ...lines];
}

export const stationShapes = (network: Network): Feature<Point>[] =>
  network.stations.map(({ id, name, lon, lat, lineIds }) =>
    pointShape([lon, lat], { id, name, change: lineIds.length > 1 }),
  );

/** Anything drawn as a marker with a number in it. */
export type Runner = Vehicle | (Train & { mode: "subway" });

export const isTrain = (runner: Runner): runner is Train & { mode: "subway" } =>
  runner.mode === "subway";
export const routeOf = (runner: Runner) => (isTrain(runner) ? runner.lineId : runner.routeId);

/** Trains have an inner ring, because where they are is an estimate. */
export const iconName = (tone: Tone, pointing: boolean, ring: boolean) =>
  `${tone}${pointing ? " pointing" : ""}${ring ? " ring" : ""}`;

export interface Look {
  colourBy: ColourBy;
  /** Null when nothing is chosen, so nothing is dimmed. */
  lit: ReadonlySet<string> | null;
  chosenId: string | null;
}

const LAYER = { bus: 1, streetcar: 2, subway: 3 } as const;

export function runnerShape(
  { item, at, bearing }: Placed<Runner>,
  { colourBy, lit, chosenId }: Look,
): Feature<Point> {
  const train = isTrain(item);
  const tone = train ? lineTone(item.lineId) : toneOf(item, colourBy);
  const route = routeOf(item);
  const bright = item.id === chosenId || !lit || lit.has(route);
  return pointShape(at, {
    id: item.id,
    route,
    train,
    tone,
    bright,
    icon: iconName(tone, item.bearing !== null, train),
    bearing: item.bearing === null ? 0 : Math.round(bearing),
    order: item.id === chosenId ? 9 : bright && lit ? 8 : LAYER[item.mode],
  });
}
