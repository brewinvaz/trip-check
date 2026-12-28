"use client";

import type { CSSProperties } from "react";
import { type ColourBy, PALETTES, type Tone } from "@/lib/map/colors";
import { Segments } from "../ui";
import { setMapOptions, useMapOptions } from "./state";

const LEGENDS: Record<ColourBy, { tones: Tone[]; word: string }[]> = {
  type: [
    { tones: ["bus"], word: "Bus" },
    { tones: ["car"], word: "Streetcar" },
    { tones: ["line1", "line2", "line4", "line5"], word: "Train, by line" },
  ],
  late: [
    { tones: ["early"], word: "Early" },
    { tones: ["good"], word: "On time" },
    { tones: ["late"], word: "Late" },
    { tones: ["bad"], word: "Very late" },
    { tones: ["unsure"], word: "Not known" },
  ],
  full: [
    { tones: ["good"], word: "Seats" },
    { tones: ["late"], word: "Few seats" },
    { tones: ["bad"], word: "Full" },
    { tones: ["unsure"], word: "Not known" },
  ],
};

/** The same colours as the markers, in both themes. */
const dot = (tone: Tone) =>
  ({
    "--light": PALETTES.light.tones[tone][0],
    "--dark": PALETTES.dark.tones[tone][0],
  }) as CSSProperties;

/** What the colour of a marker means, and a choice of what it shows. */
export function Legend() {
  const { colourBy } = useMapOptions();
  return (
    <div className="grid gap-3">
      <Segments
        label="Colour by"
        value={colourBy}
        options={[
          { value: "type", label: "Type" },
          { value: "late", label: "Late" },
          { value: "full", label: "Full" },
        ]}
        onChange={(next) => setMapOptions({ colourBy: next })}
      />
      <ul className="flex min-h-[46px] list-none flex-wrap content-start gap-x-4 gap-y-1.5 p-0 text-[13.5px]">
        {LEGENDS[colourBy].map(({ tones, word }) => (
          <li key={word} className="flex items-center gap-2">
            <span className="flex">
              {tones.map((tone, n) => (
                <i
                  key={tone}
                  style={dot(tone)}
                  className={`size-2.5 rounded-full bg-[var(--light)] dark:bg-[var(--dark)] ${n ? "-ml-[3px]" : ""}`}
                />
              ))}
            </span>
            {word}
          </li>
        ))}
      </ul>
    </div>
  );
}
