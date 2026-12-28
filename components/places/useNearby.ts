"use client";

import { useState } from "react";
import { call, Refused } from "@/lib/client/api";
import type { NearbyAnswer } from "@/lib/types";
import { whyNoLocation } from "./nearby";

type State =
  | { step: "idle" | "finding" }
  | { step: "failed"; error: string }
  | { step: "found"; answer: NearbyAnswer };

const locate = () =>
  new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12_000,
      maximumAge: 30_000,
    }),
  );

/** Asks for the location only when `find` is called, sends it once and forgets it. */
export function useNearby() {
  const [state, setState] = useState<State>({ step: "idle" });

  async function find() {
    setState({ step: "finding" });
    try {
      if (!navigator.geolocation) throw new Error(whyNoLocation(2));
      const { coords } = await locate().catch((error: GeolocationPositionError) => {
        throw new Error(whyNoLocation(error.code));
      });
      const body = { lat: coords.latitude, lon: coords.longitude };
      setState({ step: "found", answer: await call<NearbyAnswer>("/api/nearby", { body }) });
    } catch (error) {
      const { message } = error instanceof Error ? error : new Refused(0, {});
      setState({ step: "failed", error: message });
    }
  }

  return { state, find };
}
