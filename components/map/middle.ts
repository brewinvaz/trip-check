"use client";

import { useSyncExternalStore } from "react";
import type { View } from "@/lib/map/view";

/** Where the map was last at rest. It outlives the map, so going back to it finds the same place. */
let view: View | null = null;
const listeners = new Set<() => void>();

export function setMapView(next: View): void {
  view = next;
  for (const listener of listeners) listener();
}

export const mapView = (): View | null => view;

export function useMapView(): View | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    mapView,
    () => null,
  );
}
