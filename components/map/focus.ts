"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Mode } from "@/lib/types";

/** What the screen is about. The map lights it up and dims everything else. */
export interface Focus {
  routes?: { id: string; mode?: Mode }[];
  stopId?: string;
  stationId?: string;
  dockId?: string;
  roadId?: string;
  vehicleId?: string;
  trainId?: string;
  /** Keep the vehicle in the middle as it moves. */
  follow?: boolean;
  /** Longitude, latitude. The map moves here when nothing else says where to look. */
  at?: [number, number];
}

const none: Focus = {};
let focus: Focus = none;
const listeners = new Set<() => void>();

function change(next: Focus) {
  focus = next;
  for (const listener of listeners) listener();
}

export function useFocus(): Focus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => focus,
    () => none,
  );
}

/** Call it from a screen. The focus goes when the screen does. */
export function useMapFocus(next: Focus | null): void {
  const key = JSON.stringify(next);
  useEffect(() => {
    const wanted = JSON.parse(key) as Focus | null;
    if (!wanted) return;
    change(wanted);
    return () => {
      if (focus === wanted) change(none);
    };
  }, [key]);
}
