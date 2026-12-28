import type { Vehicle } from "@/lib/types";

export type MapTheme = "light" | "dark";
export type ColourBy = "type" | "late" | "full";

/** Brighter than the badges, so thin lines still read on the map. The second is for words on top. */
const LINES = {
  line1: ["#f8c800", "#2b2200"],
  line2: ["#00a44c", "#ffffff"],
  line4: ["#b0207a", "#ffffff"],
  line5: ["#f07c1c", "#231200"],
  line6: ["#8b949c", "#10151b"],
} as const;

/** Subway line number to colour. */
export const LINE_COLOURS = Object.fromEntries(
  Object.entries(LINES).map(([tone, [colour]]) => [tone.replace("line", ""), colour]),
);

/** What a marker is painted as. */
export type Tone =
  "bus" | "car" | "early" | "good" | "late" | "bad" | "unsure" | keyof typeof LINES;

export interface Palette {
  ground: string;
  water: string;
  park: string;
  street: string;
  road: string;
  highway: string;
  rail: string;
  area: string;
  halo: string;
  station: string;
  stationEdge: string;
  bus: string;
  car: string;
  ring: string;
  teal: string;
  closed: string;
  roadwork: string;
  /** Fill, then number. */
  tones: Record<Tone, readonly [string, string]>;
  glow: { car: number; line: number; lit: number };
  web: { bus: number; car: number };
}

export const PALETTES: Record<MapTheme, Palette> = {
  dark: {
    ground: "#0b111b",
    water: "#081c30",
    park: "#0f201d",
    street: "#1a2434",
    road: "#253247",
    highway: "#2d3c54",
    rail: "#2a3548",
    area: "#66748a",
    halo: "#0b111b",
    station: "#e3e9f2",
    stationEdge: "#0b111b",
    bus: "#ff5d67",
    car: "#4d92ff",
    ring: "#080c14",
    teal: "#47d7cc",
    closed: "#8b98ad",
    roadwork: "#ffb648",
    tones: {
      bus: ["#ff5d67", "#ffffff"],
      car: ["#4d92ff", "#ffffff"],
      early: ["#4d92ff", "#ffffff"],
      good: ["#3ccf93", "#04150e"],
      late: ["#ffc24d", "#1f1500"],
      bad: ["#ff5d67", "#ffffff"],
      unsure: ["#5b6a82", "#ffffff"],
      ...LINES,
    },
    glow: { car: 0.34, line: 0.4, lit: 0.6 },
    web: { bus: 0.26, car: 0.8 },
  },
  light: {
    ground: "#ebeff5",
    water: "#bcdcf5",
    park: "#d3ead0",
    street: "#ffffff",
    road: "#ffffff",
    highway: "#fbfcfe",
    rail: "#c5ccd8",
    area: "#7b8798",
    halo: "#ffffff",
    station: "#1b2738",
    stationEdge: "#1b2738",
    bus: "#d11f2f",
    car: "#1d5bd0",
    ring: "#ffffff",
    teal: "#08787a",
    closed: "#76839a",
    roadwork: "#b35c00",
    tones: {
      bus: ["#d11f2f", "#ffffff"],
      car: ["#1d5bd0", "#ffffff"],
      early: ["#1d5bd0", "#ffffff"],
      good: ["#0a8558", "#ffffff"],
      late: ["#f0a020", "#1f1500"],
      bad: ["#d11f2f", "#ffffff"],
      unsure: ["#7b8798", "#ffffff"],
      ...LINES,
    },
    glow: { car: 0.14, line: 0.2, lit: 0.35 },
    web: { bus: 0.24, car: 0.72 },
  },
};

const FULLNESS = { seats: "good", few: "late", full: "bad" } as const;

/** On time is 1 minute early to 5 late, and very late is over 10. */
export function toneOf(vehicle: Vehicle, by: ColourBy): Tone {
  if (by === "full") return vehicle.crowding ? FULLNESS[vehicle.crowding] : "unsure";
  if (by === "late") {
    const late = vehicle.lateness;
    if (late === null) return "unsure";
    if (late < -60) return "early";
    if (late <= 300) return "good";
    return late <= 600 ? "late" : "bad";
  }
  return vehicle.mode === "streetcar" ? "car" : "bus";
}

export const lineTone = (lineId: string): Tone =>
  `line${lineId}` in LINES ? (`line${lineId}` as Tone) : "unsure";
