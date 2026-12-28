"use client";

import { Chip } from "../ui";
import { type Counts, setMapOptions, useCounts, useMapOptions } from "./state";

const KINDS = [
  { key: "buses", name: "Buses" },
  { key: "streetcars", name: "Streetcars" },
  { key: "subway", name: "Subway" },
] as const;

/** Shows or hides each kind on the map. `initial` is what the server counted. */
export function Filters({
  initial,
  chipClass = "",
}: {
  initial?: Counts | null;
  chipClass?: string;
}) {
  const options = useMapOptions();
  const live = useCounts();
  const counts = live === undefined ? initial : live;
  return (
    <fieldset aria-label="Show on the map" className="m-0 flex min-w-0 gap-1.5">
      {KINDS.map(({ key, name }) => (
        <Chip
          key={key}
          on={options[key]}
          className={`tabular-nums ${chipClass}`}
          onClick={() => setMapOptions({ [key]: !options[key] })}
        >
          {name}
          {key !== "subway" && (
            <span
              className={`inline-block text-right font-normal text-mute ${key === "buses" ? "min-w-[5ch]" : "min-w-[3ch]"}`}
            >
              {counts?.[key].toLocaleString("en-CA")}
            </span>
          )}
        </Chip>
      ))}
    </fieldset>
  );
}
