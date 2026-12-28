import type { Mode, Spacing, Stop } from "@/lib/types";

/** "King St W at Bathurst St" is split into its street and the one that crosses it. A station stays whole. */
export function streetsOf(name: string): { street: string | null; cross: string } {
  const at = name.indexOf(" at ");
  if (name.slice(0, at).endsWith(" Station")) return { street: null, cross: name.slice(0, at) };
  return at < 0
    ? { street: null, cross: name }
    : { street: name.slice(0, at), cross: name.slice(at + 4) };
}

export const vehicleWord = (mode: Mode, many = true) =>
  mode === "streetcar" ? (many ? "streetcars" : "streetcar") : many ? "buses" : "bus";

const COUNTS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

export interface Sentence {
  id: string;
  icon: "gap" | "bunch";
  text: string;
}

/** Long gaps first, longest at the top, then the bunches. */
export function sentencesOf(
  { gaps, bunches }: Spacing,
  mode: Mode,
  stops: Record<string, Pick<Stop, "name">>,
): Sentence[] {
  const near = (stopId: string) => {
    const stop = stops[stopId];
    return stop ? ` near ${streetsOf(stop.name).cross}` : "";
  };
  return [
    ...[...(gaps ?? [])]
      .sort((a, b) => b.minutes - a.minutes)
      .map(({ afterVehicleId, stopId, minutes, usual }) => ({
        id: `gap-${afterVehicleId}`,
        icon: "gap" as const,
        text: `There is a ${minutes} minute wait behind the ${vehicleWord(mode, false)}${near(stopId)}.${usual ? ` Usually every ${usual}.` : ""}`,
      })),
    ...(bunches ?? []).map(({ vehicleIds, stopId }) => ({
      id: `bunch-${vehicleIds.join("-")}`,
      icon: "bunch" as const,
      text: `${COUNTS[vehicleIds.length] ?? vehicleIds.length} ${vehicleWord(mode)} are close together${near(stopId)}.`,
    })),
  ];
}

export interface Strip {
  dots: { id: string; at: number }[];
  gaps: { id: string; from: number; to: number }[];
  bunches: { id: string; from: number; to: number }[];
  labels: { id: string; at: number; text: string }[];
}

/** Dots closer than this would hide each other, so they are drawn a little apart. */
const APART = 0.045;
/** Room for one label, on the narrowest phone. */
const LABEL = 0.3;

/** Where everything goes on the strip, from 0 at the first stop to 1 at the last. */
export function stripOf({ vehicles, gaps, bunches }: Spacing): Strip {
  const dots = [...vehicles].sort((a, b) => a.at - b.at).map(({ id, at }) => ({ id, at }));
  const apart = Math.min(APART, 1 / Math.max(1, dots.length));
  let least = 0;
  for (const dot of dots) {
    dot.at = Math.max(dot.at, least);
    least = dot.at + apart;
  }
  let most = 1;
  for (const dot of dots.toReversed()) {
    dot.at = Math.min(dot.at, most);
    most = dot.at - apart;
  }

  const gapBars = (gaps ?? []).flatMap(({ afterVehicleId, minutes }) => {
    const index = dots.findIndex(({ id }) => id === afterVehicleId);
    const dot = dots[index];
    return dot
      ? [{ id: `gap-${dot.id}`, from: dots[index - 1]?.at ?? 0, to: dot.at, minutes }]
      : [];
  });
  const capsules = (bunches ?? []).flatMap(({ vehicleIds }) => {
    const places = dots.filter(({ id }) => vehicleIds.includes(id)).map(({ at }) => at);
    return places.length > 1
      ? [
          {
            id: `bunch-${vehicleIds.join("-")}`,
            from: Math.min(...places),
            to: Math.max(...places),
            count: places.length,
          },
        ]
      : [];
  });

  const labels: Strip["labels"] = [];
  const wanted = [
    ...gapBars
      .toSorted((a, b) => b.minutes - a.minutes)
      .map((gap) => ({ ...gap, text: `${gap.minutes} min gap` })),
    ...capsules
      .toSorted((a, b) => b.count - a.count)
      .map((bunch) => ({ ...bunch, text: `${bunch.count} together` })),
  ];
  for (const { id, from, to, text } of wanted) {
    const at = Math.min(1 - LABEL / 2, Math.max(LABEL / 2, (from + to) / 2));
    // The sentences under the strip still say what a crowded strip has no room for.
    if (labels.every((label) => Math.abs(label.at - at) >= LABEL)) labels.push({ id, at, text });
  }
  return {
    dots,
    gaps: gapBars.map(({ id, from, to }) => ({ id, from, to })),
    bunches: capsules.map(({ id, from, to }) => ({ id, from, to })),
    labels,
  };
}
