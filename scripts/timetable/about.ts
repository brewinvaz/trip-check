import type { Trip } from "./trips.ts";

/** What a set of files holds, so that the server can tell if a newer one is there and if it's sound. */
export interface AboutFile {
  /** When the TTC last changed each download. */
  changed: { surface: string; subway: string };
  /** The first and last dates with trips. */
  surface: { from: string; to: string };
  subway: { from: string; to: string };
  counts: { routes: number; stops: number; stations: number; lines: number; trips: number };
}

export function datesOf(trips: Trip[]): { from: string; to: string } {
  const days = new Set(trips.map(({ dates }) => dates));
  const all = [...days].flatMap((dates) => [...dates]).sort();
  return { from: all[0] ?? "", to: all.at(-1) ?? "" };
}
