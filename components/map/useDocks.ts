"use client";

import { useEffect, useMemo } from "react";
import { useLive } from "@/lib/client/useLive";
import { dockShapes } from "@/lib/map/docks";
import type { Scene } from "@/lib/map/scene";
import { MINUTE } from "@/lib/time";
import type { Dock, FeedStatus, LonLat } from "@/lib/types";

export type DocksAnswer = { feed: FeedStatus; docks: Dock[] };

/** Bike Share docks, only while they are switched on or one is chosen. Says where the chosen one is. */
export function useDocks(scene: Scene | null, on: boolean, chosenId?: string): LonLat | null {
  const { data } = useLive<DocksAnswer>(on || chosenId ? "/api/docks" : null, MINUTE);
  const docks = data?.docks;
  useEffect(() => {
    scene?.setShapes("docks", dockShapes(docks ?? []));
  }, [scene, docks]);
  return useMemo(() => {
    const dock = docks?.find(({ id }) => id === chosenId);
    return dock ? [dock.lon, dock.lat] : null;
  }, [docks, chosenId]);
}
