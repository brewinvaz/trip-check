"use client";

import { createContext, useContext, useEffect } from "react";
import { optionFor, type RideDraft } from "@/lib/client/builder";
import { useLive } from "@/lib/client/useLive";
import type { Place, RideOption } from "@/lib/types";

/** The timetable doesn't change while someone builds a trip, so going back a question is instant. */
const seen = new Map<string, RideOption[]>();

/** The choices behind rides that were saved before, found by the server so that the page starts complete. */
export const SavedRides = createContext<RideOption[]>([]);

/** What leaves from a place. */
export function useRides(place: Place | null) {
  const path = place && `/api/rides?kind=${place.kind}&id=${encodeURIComponent(place.id)}`;
  const { data, error, refresh } = useLive<RideOption[]>(path);
  useEffect(() => {
    if (path && data) seen.set(path, data);
  }, [path, data]);
  const rides = data ?? (path ? (seen.get(path) ?? null) : null);
  return { rides, error: rides ? null : error, refresh };
}

/** The choice a finished ride was made from, with its names. */
export function useOption(ride: RideDraft | null) {
  const saved = useContext(SavedRides);
  const known = ride && optionFor(saved, ride);
  const reaches = known?.to.some(({ id }) => id === ride?.toId) ? known : null;
  const { rides, error } = useRides(reaches ? null : (ride?.place ?? null));
  return {
    option: reaches ?? (ride && optionFor(rides, ride)),
    loading: Boolean(ride?.place) && !reaches && !rides && !error,
  };
}
