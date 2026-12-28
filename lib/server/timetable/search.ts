import type { NearbyAnswer, SearchAnswer, Stop } from "@/lib/types";
import { away } from "./away";
import { timetable } from "./files";

/** Names people still use for stations that have been renamed. */
const OLD_NAMES: Record<string, string> = {
  tmu: "dundas toronto metropolitan university",
  cedarvale: "eglinton west",
  "sheppard-west": "downsview",
  "vaughan-metropolitan-centre": "vmc",
  "highway-407": "hwy",
};
const SHORT: Record<string, string> = {
  street: "st",
  saint: "st",
  avenue: "ave",
  av: "ave",
  road: "rd",
  drive: "dr",
  boulevard: "blvd",
  crescent: "cres",
  stn: "station",
  mount: "mt",
};
const SKIPPED = new Set(["and", "at", "the", "to"]);

export const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !SKIPPED.has(word))
    .map((word) => SHORT[word] ?? word);

/** Fewer letters than this could be the start of too many words. */
const TELLING = 3;
/** Names with the letters as they were typed come before those with only a short form. */
const LATER = 100;

/** "stree" is on its way to "street", and names say "St" for that. */
function shortOf(word: string): string | null {
  if (word.length < TELLING) return null;
  const long = Object.keys(SHORT).find((whole) => whole.startsWith(word));
  return (long && SHORT[long]) ?? null;
}

function place(word: string | null, name: string[], more = 0): number | null {
  const at = word === null ? -1 : name.findIndex((other) => other.startsWith(word));
  return at < 0 ? null : at + (name[at] === word ? 0 : 0.5) + more;
}

/** How far down the name the typed words are found, or null when one is missing. Lower is better. */
export function rank(typed: string[], name: string[]): number | null {
  let score = 0;
  for (const word of typed) {
    const found = place(word, name) ?? place(shortOf(word), name, LATER);
    if (found === null) return null;
    score += found;
  }
  return score;
}

function best<T>(items: T[], score: (item: T) => number | null, count: number): T[] {
  return items
    .flatMap((item) => {
      const found = score(item);
      return found === null ? [] : [{ item, found }];
    })
    .sort((a, b) => a.found - b.found)
    .slice(0, count)
    .map(({ item }) => item);
}

/** Working out 9,000 names' words takes a while, so it's done once. */
const stopWords = new WeakMap<Stop, string[]>();
function wordsOfStop(stop: Stop): string[] {
  const words = stopWords.get(stop) ?? wordsOf(stop.name);
  stopWords.set(stop, words);
  return words;
}

/** Buses on a branch show a letter, as in "52G", and the timetable only knows the 52. */
function withoutLetter(word: string): string {
  const number = /^(\d+)[a-z]$/.exec(word)?.[1] ?? "";
  const mode = timetable().routes.get(number)?.mode;
  return mode && mode !== "subway" ? number : word;
}

/** Best match first. An empty box finds nothing. */
export async function search(text: string): Promise<SearchAnswer> {
  const { routes, stations, stops } = timetable();
  const typed = wordsOf(text.slice(0, 80));
  const [first = ""] = typed;
  if (!first) return { routes: [], stations: [], stops: [] };
  const asRoute = typed.map(withoutLetter);
  const lettered = asRoute.find((word, i) => word !== typed[i]);
  const number = typed.length === 1 && /^\d+$/.test(first) ? first : null;

  return {
    routes: best(
      [...routes.values()],
      (route) => {
        if (lettered && route.id !== lettered) return null;
        if (route.id === asRoute[0] && typed.length === 1) return -1;
        if (number) return route.id.startsWith(number) ? 0 : null;
        const line = route.mode === "subway" ? ["line"] : [];
        return rank(asRoute, [route.id, ...line, ...wordsOf(route.name), route.mode]);
      },
      6,
    ),
    stations: best(
      [...stations.values()],
      (station) => rank(typed, wordsOf(`${station.name} station ${OLD_NAMES[station.id] ?? ""}`)),
      6,
    ).map(({ id, name, lineIds }) => ({ id, name, lineIds })),
    stops: best(
      [...stops.values()],
      (stop) => {
        if (number) return stop.id === number ? -1 : stop.id.startsWith(number) ? 0 : null;
        const found = rank(typed, wordsOfStop(stop));
        // Between equal names, the stop with more routes is likelier to be the one.
        return found === null ? null : found - Math.min(stop.routeIds.length, 9) / 100;
      },
      12,
    ),
  };
}

/** The closest stops and stations. People walk further for the subway. */
export async function nearby(lat: number, lon: number, metres = 600): Promise<NearbyAnswer> {
  const { stations, stops } = timetable();
  const from = { lat, lon };
  const closest = <T extends { lat: number; lon: number }>(items: Iterable<T>, limit: number) =>
    [...items]
      .map((item) => ({ item, metres: Math.round(away(from, item)) }))
      .filter((found) => found.metres <= limit)
      .sort((a, b) => a.metres - b.metres);
  return {
    stations: closest(stations.values(), metres * 2)
      .slice(0, 5)
      .map(({ item: { id, name, lineIds }, metres }) => ({
        station: { id, name, lineIds },
        metres,
      })),
    stops: closest(stops.values(), metres)
      .slice(0, 20)
      .map(({ item, metres }) => ({ stop: item, metres })),
  };
}
