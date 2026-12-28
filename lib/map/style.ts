import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  LineLayerSpecification,
  StyleSpecification,
} from "maplibre-gl";
import { LINE_COLOURS, type MapTheme, PALETTES, type Palette } from "./colors";
import { collect, type Kind } from "./shapes";

export const TILES = "https://tiles.openfreemap.org/planet";
const GLYPHS = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
export const REGULAR = ["Noto Sans Regular"];
export const BOLD = ["Noto Sans Bold"];

/** Everything of ours that changes is in one of these, filled in once the style has loaded. */
export const SOURCES = [
  "routes",
  "closed",
  "roads",
  "stations",
  "stops",
  "docks",
  "chosen",
  "me",
] as const;

type Paint = NonNullable<LineLayerSpecification["paint"]>;
export type Sizes = [zoom: number, size: number | ExpressionSpecification][];

/** A size that grows with the zoom. */
export const grow = (...sizes: Sizes): ExpressionSpecification =>
  ["interpolate", ["exponential", 1.5], ["zoom"], ...sizes.flat()] as ExpressionSpecification;

const classes = (...names: string[]): FilterSpecification => [
  "match",
  ["get", "class"],
  names,
  true,
  false,
];
const ofKind = (kind: Kind): FilterSpecification => ["==", ["get", "kind"], kind];
const round = { "line-cap": "round", "line-join": "round" } as const;

const lineColour: ExpressionSpecification = [
  "match",
  ["get", "id"],
  ...Object.entries(LINE_COLOURS).flat(),
  "#8b949c",
] as unknown as ExpressionSpecification;

/** Quiet streets, water and parks, so the routes stand out. */
function ground(colours: Palette): LayerSpecification[] {
  const base = { source: "base" };
  const street = (id: string, names: string[], colour: string, sizes: Sizes) =>
    ({
      ...base,
      id,
      type: "line",
      "source-layer": "transportation",
      filter: classes(...names),
      layout: round,
      paint: { "line-color": colour, "line-width": grow(...sizes) },
    }) satisfies LayerSpecification;
  const park = { "fill-color": colours.park };
  const water = { "fill-color": colours.water };
  return [
    { id: "ground", type: "background", paint: { "background-color": colours.ground } },
    {
      ...base,
      id: "woods",
      type: "fill",
      "source-layer": "landcover",
      filter: classes("wood", "grass"),
      paint: { ...park, "fill-opacity": 0.85 },
    },
    { ...base, id: "parks", type: "fill", "source-layer": "park", paint: park },
    {
      ...base,
      id: "greens",
      type: "fill",
      "source-layer": "landuse",
      filter: classes("cemetery", "pitch", "stadium", "garden", "park"),
      paint: park,
    },
    { ...base, id: "water", type: "fill", "source-layer": "water", paint: water },
    {
      ...base,
      id: "rivers",
      type: "line",
      "source-layer": "waterway",
      paint: { "line-color": colours.water, "line-width": 1.4 },
    },
    street("streets", ["minor", "tertiary"], colours.street, [
      [12, 0.6],
      [14, 2],
      [16, 7],
    ]),
    street("main-streets", ["trunk", "primary", "secondary"], colours.road, [
      [10, 0.9],
      [12, 2],
      [15, 8],
    ]),
    street("highways", ["motorway"], colours.highway, [
      [10, 1.2],
      [12, 3],
      [15, 9],
    ]),
    {
      ...base,
      id: "railways",
      type: "line",
      "source-layer": "transportation",
      filter: classes("rail"),
      paint: { "line-color": colours.rail, "line-width": 1, "line-dasharray": [4, 3] },
    },
  ];
}

/** Layers that fade when a route is chosen, with how strong each is when none is. */
export function webOpacity(theme: MapTheme): Record<string, number> {
  const { glow, web } = PALETTES[theme];
  return {
    "bus-routes": web.bus,
    "car-glow": glow.car,
    "car-routes": web.car,
    "line-glow": glow.line,
  };
}

/** A faint web of buses, glowing streetcar lines, and thick subway lines on top. */
function transit(colours: Palette, theme: MapTheme): LayerSpecification[] {
  const strength = webOpacity(theme);
  const line = (id: string, filter: FilterSpecification, paint: Paint) =>
    ({
      id,
      type: "line",
      source: "routes",
      filter,
      layout: round,
      paint: { "line-opacity": strength[id] ?? 1, ...paint },
    }) satisfies LayerSpecification;
  return [
    line("bus-routes", ofKind("bus"), {
      "line-color": colours.bus,
      "line-width": grow([10, 0.6], [12.5, 1.3], [15, 2.6]),
    }),
    line("car-glow", ofKind("car"), {
      "line-color": colours.car,
      "line-width": grow([10, 4], [12.5, 9], [15, 18]),
      "line-blur": grow([10, 3], [12.5, 7], [15, 14]),
    }),
    line("car-routes", ofKind("car"), {
      "line-color": colours.car,
      "line-width": grow([10, 0.9], [12.5, 2.1], [15, 4]),
    }),
    line("line-glow", ofKind("line"), {
      "line-color": lineColour,
      "line-width": grow([10, 8], [12.5, 17], [15, 30]),
      "line-blur": grow([10, 6], [12.5, 13], [15, 24]),
    }),
    line("line-edge", ofKind("line"), {
      "line-color": colours.ring,
      "line-width": grow([10, 3.6], [12.5, 7.8], [15, 13]),
    }),
    line("lines", ofKind("line"), {
      "line-color": lineColour,
      "line-width": grow([10, 2.2], [12.5, 5], [15, 9]),
    }),
  ];
}

export const LIT_LAYERS = ["lit-glow", "lit-edge", "lit"] as const;
export const litFilter = (ids: string[]): FilterSpecification => [
  "in",
  ["get", "id"],
  ["literal", ids],
];

/** The chosen route: a glow, an edge, and the line. */
function lit(colours: Palette): LayerSpecification[] {
  const colour: ExpressionSpecification = [
    "match",
    ["get", "kind"],
    "bus",
    colours.bus,
    "car",
    colours.car,
    lineColour,
  ];
  const line = (id: (typeof LIT_LAYERS)[number], paint: Paint) =>
    ({
      id,
      type: "line",
      source: "routes",
      filter: litFilter([]),
      layout: round,
      paint,
    }) satisfies LayerSpecification;
  return [
    line("lit-glow", {
      "line-color": colour,
      "line-width": grow([10, 14], [13, 22], [16, 34]),
      "line-blur": grow([10, 11], [13, 17], [16, 26]),
      "line-opacity": colours.glow.lit,
    }),
    line("lit-edge", {
      "line-color": colours.ring,
      "line-width": grow([10, 6], [13, 9], [16, 14]),
    }),
    line("lit", { "line-color": colour, "line-width": grow([10, 3.2], [13, 5], [16, 9]) }),
  ];
}

function closed(colours: Palette): LayerSpecification[] {
  const width = grow([10, 2.4], [12.5, 5.4], [15, 9.4]);
  return [
    {
      id: "closed-under",
      type: "line",
      source: "closed",
      paint: { "line-color": colours.ring, "line-width": width },
    },
    {
      id: "closed",
      type: "line",
      source: "closed",
      paint: { "line-color": colours.closed, "line-width": width, "line-dasharray": [1.3, 0.9] },
    },
  ];
}

function roads(colours: Palette): LayerSpecification[] {
  return [
    {
      id: "roads-under",
      type: "line",
      source: "roads",
      layout: round,
      paint: { "line-color": colours.ring, "line-width": grow([11, 3.4], [14, 8.5], [16, 14]) },
    },
    {
      id: "roads",
      type: "line",
      source: "roads",
      paint: {
        "line-color": colours.roadwork,
        "line-width": grow([11, 2], [14, 5], [16, 9]),
        "line-dasharray": [1.1, 0.7],
      },
    },
    {
      id: "road-corners",
      type: "circle",
      source: "roads",
      filter: ["==", ["geometry-type"], "Point"],
      paint: {
        "circle-radius": grow([11, 2], [14, 5], [16, 8]),
        "circle-color": colours.roadwork,
        "circle-stroke-color": colours.ring,
        "circle-stroke-width": 2,
      },
    },
  ];
}

const isChange: ExpressionSpecification = ["get", "change"];

function places(colours: Palette): LayerSpecification[] {
  const sized = (change: number, plain: number): ExpressionSpecification => [
    "case",
    isChange,
    change,
    plain,
  ];
  return [
    {
      id: "areas",
      type: "symbol",
      source: "base",
      "source-layer": "place",
      filter: classes("suburb", "neighbourhood", "quarter"),
      layout: {
        "text-field": ["get", "name"],
        "text-font": REGULAR,
        "text-size": 10.5,
        "text-transform": "uppercase",
        "text-letter-spacing": 0.09,
        "text-max-width": 7,
      },
      paint: {
        "text-color": colours.area,
        "text-halo-color": colours.halo,
        "text-halo-width": 1.2,
      },
    },
    {
      id: "stops",
      type: "circle",
      source: "stops",
      minzoom: 12,
      paint: {
        "circle-radius": grow([12, 1.8], [14, 4], [16, 6]),
        "circle-color": "#ffffff",
        "circle-stroke-color": colours.stationEdge,
        "circle-stroke-width": grow([12, 0.8], [14, 1.8]),
      },
    },
    {
      id: "station-dots",
      type: "circle",
      source: "stations",
      paint: {
        "circle-radius": grow([10, 2], [12.5, sized(5.4, 3.8)], [15, sized(9, 7)]),
        "circle-color": "#ffffff",
        "circle-stroke-color": colours.stationEdge,
        "circle-stroke-width": grow([10, 1], [12.5, 2], [15, 2.6]),
      },
    },
    {
      id: "chosen",
      type: "circle",
      source: "chosen",
      paint: {
        "circle-radius": 26,
        "circle-color": colours.teal,
        "circle-opacity": 0.24,
        "circle-stroke-color": colours.teal,
        "circle-stroke-width": 3,
      },
    },
    {
      id: "station-names",
      type: "symbol",
      source: "stations",
      layout: {
        "text-field": ["get", "name"],
        "text-font": BOLD,
        "text-size": grow([11, 10], [12.5, 11.5], [15, 14]),
        "text-variable-anchor": ["left", "right", "top", "bottom"],
        "text-radial-offset": 0.8,
        "text-max-width": 8,
        "text-optional": true,
        "symbol-sort-key": ["case", isChange, 0, 1],
      },
      paint: {
        "text-color": colours.station,
        "text-halo-color": colours.halo,
        "text-halo-width": 2,
      },
    },
    {
      id: "me",
      type: "circle",
      source: "me",
      paint: {
        "circle-radius": 8,
        "circle-color": colours.teal,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 3,
      },
    },
  ];
}

export function mapStyle(theme: MapTheme): StyleSpecification {
  const colours = PALETTES[theme];
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: {
      base: { type: "vector", url: TILES },
      ...Object.fromEntries(
        SOURCES.map((id) => [id, { type: "geojson" as const, data: collect([]) }]),
      ),
    },
    layers: [
      ...ground(colours),
      ...transit(colours, theme),
      ...lit(colours),
      ...closed(colours),
      ...roads(colours),
      ...places(colours),
    ],
  };
}
