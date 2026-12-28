import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import { type MapTheme, PALETTES } from "./colors";
import { BOLD, grow } from "./style";

/** Layers with pictures of our own, which go on the map after the pictures do. */
/** Far out, faded markers pile up into a blot, so they fade more. */
const dimmed = (far: number, near: number): ExpressionSpecification => {
  const bright: ExpressionSpecification = ["get", "bright"];
  const at = (faded: number): ExpressionSpecification => ["case", bright, 1, faded];
  return ["interpolate", ["linear"], ["zoom"], 11, at(far), 13, at(near)];
};

export const vehicleLayer = (theme: MapTheme): LayerSpecification => ({
  id: "vehicles",
  type: "symbol",
  source: "vehicles",
  layout: {
    "icon-image": ["get", "icon"],
    "icon-size": grow([10, 0.4], [12, 0.68], [12.8, 0.84], [15, 1.1]),
    "icon-rotate": ["get", "bearing"],
    "icon-rotation-alignment": "map",
    "icon-allow-overlap": true,
    "icon-ignore-placement": true,
    "text-field": ["get", "route"],
    "text-font": BOLD,
    "text-size": grow([11, 5], [12, 7.7], [12.8, 8.8], [15, 12.5]),
    "text-letter-spacing": -0.03,
    "text-allow-overlap": true,
    "text-ignore-placement": true,
    "symbol-sort-key": ["get", "order"],
  },
  paint: {
    "text-color": [
      "match",
      ["get", "tone"],
      ...Object.entries(PALETTES[theme].tones).flatMap(([tone, [, text]]) => [tone, text]),
      "#ffffff",
    ] as unknown as string,
    "icon-opacity": dimmed(0.12, 0.26),
    "text-opacity": dimmed(0, 0.2),
  },
});

export const dockLayer = (theme: MapTheme): LayerSpecification => ({
  id: "docks",
  type: "symbol",
  source: "docks",
  layout: {
    "icon-image": ["get", "icon"],
    "icon-size": grow([11, 0.3], [13, 0.62], [15, 1.05]),
    "icon-allow-overlap": true,
    "text-field": ["step", ["zoom"], "", 14, ["to-string", ["get", "bikes"]]],
    "text-font": BOLD,
    "text-size": grow([14, 9], [16, 11.5]),
    "text-optional": true,
  },
  paint: { "text-color": PALETTES[theme].station },
});
