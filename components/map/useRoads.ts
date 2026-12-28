"use client";

import type { Feature } from "geojson";
import { useEffect, useMemo } from "react";
import { useLive } from "@/lib/client/useLive";
import type { Scene } from "@/lib/map/scene";
import { lineShape, pointShape } from "@/lib/map/shapes";
import { makeTrack, pointOnTrack } from "@/lib/map/track";
import { MINUTE } from "@/lib/time";
import type { FeedStatus, LonLat, RoadClosure } from "@/lib/types";

export type RoadsAnswer = { feed: FeedStatus; roads: RoadClosure[] };
export const ROADS_EVERY = 5 * MINUTE;

/** Closed roads, only while they are switched on or one is chosen. Gives the middle of the chosen one. */
export function useRoads(scene: Scene | null, on: boolean, chosenId?: string): LonLat | null {
  const { data } = useLive<RoadsAnswer>(on || chosenId ? "/api/roads" : null, ROADS_EVERY);
  const roads = data?.roads;
  useEffect(() => {
    scene?.setShapes(
      "roads",
      (roads ?? []).flatMap(({ id, shape }): Feature[] => {
        const [corner] = shape;
        if (!corner) return [];
        return [shape.length > 1 ? lineShape(shape, { id }) : pointShape(corner, { id })];
      }),
    );
  }, [scene, roads]);
  return useMemo(() => {
    const road = roads?.find(({ id }) => id === chosenId);
    if (!road?.shape.length) return null;
    const track = makeTrack(road.shape);
    return pointOnTrack(track, (track.metres.at(-1) ?? 0) / 2);
  }, [roads, chosenId]);
}
