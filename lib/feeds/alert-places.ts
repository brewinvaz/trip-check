import type { Line, Station } from "@/lib/types";

type Named = Pick<Station, "id" | "name">;

const simple = (name: string) =>
  name
    .toLowerCase()
    .replace(/\bstation\b/g, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Finds a station by the name an alert uses. The alerts shorten some: "Vaughan", "Yonge". A short name
 * counts only when it fits one station.
 */
export function stationNamed<T extends Named>(name: string, stations: T[]): T | null {
  const wanted = simple(name);
  if (!wanted) return null;
  const exact = stations.find((station) => simple(station.name) === wanted);
  if (exact) return exact;
  const close = stations.filter((station) => {
    const full = simple(station.name);
    return full.startsWith(`${wanted} `) || full.endsWith(` ${wanted}`);
  });
  return close.length === 1 ? (close[0] ?? null) : null;
}

/** Every station from one to the other, ends included, in the order that trains would pass them. */
export function stationsBetween(
  from: string | null | undefined,
  to: string | null | undefined,
  line: Pick<Line, "stationIds">,
  stations: Named[],
): string[] {
  const onLine = stations.filter((station) => line.stationIds.includes(station.id));
  const [start, end] = [from, to].map((name) => {
    const station = name ? stationNamed(name, onLine) : null;
    return station ? line.stationIds.indexOf(station.id) : null;
  });
  const first = start ?? end;
  const last = end ?? start;
  if (first === null || first === undefined || last === null || last === undefined) return [];
  return first <= last
    ? line.stationIds.slice(first, last + 1)
    : line.stationIds.slice(last, first + 1).reverse();
}
