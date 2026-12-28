"use client";

import { useSyncExternalStore } from "react";
import type { ColourBy } from "@/lib/map/colors";

/** A value that the map and the screens over it share. */
function shared<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    set(next: T) {
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of listeners) listener();
    },
    get: () => value,
    use: () =>
      useSyncExternalStore(
        subscribe,
        () => value,
        () => initial,
      ),
  };
}

export interface MapOptions {
  buses: boolean;
  streetcars: boolean;
  subway: boolean;
  docks: boolean;
  roads: boolean;
  colourBy: ColourBy;
}

const options = shared<MapOptions>({
  buses: true,
  streetcars: true,
  subway: true,
  docks: false,
  roads: false,
  colourBy: "type",
});
export const useMapOptions = options.use;
export const setMapOptions = (change: Partial<MapOptions>) =>
  options.set({ ...options.get(), ...change });

export interface Counts {
  buses: number;
  streetcars: number;
}

/** How many are out now. Null until we know, and while the feed isn't live. */
const counts = shared<Counts | null | undefined>(undefined);
export const useCounts = counts.use;
export const setCounts = counts.set;

export type Where = "off" | "asking" | "shown" | "refused" | "away";
/** Whether the map shows where the person is. The place itself stays in the map. */
const where = shared<Where>("off");
export const useWhere = where.use;
export const setWhere = where.set;

type Command = "fit" | "locate";
const commands = new EventTarget();
/** Asks the map to move. */
export const tellMap = (command: Command) => commands.dispatchEvent(new Event(command));
export function onTold(command: Command, act: () => void): () => void {
  commands.addEventListener(command, act);
  return () => commands.removeEventListener(command, act);
}
