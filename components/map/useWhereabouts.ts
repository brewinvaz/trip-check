"use client";

import { type RefObject, useEffect } from "react";
import type { Scene } from "@/lib/map/scene";
import { pointShape } from "@/lib/map/shapes";
import { contains, LIMITS, paddingFor } from "@/lib/map/view";
import type { LonLat } from "@/lib/types";
import { onTold, setWhere } from "./state";

/** Shows where the person is, once, after they tap the button. It is never sent anywhere. */
export function useWhereabouts(
  scene: Scene | null,
  holder: RefObject<HTMLDivElement | null>,
): void {
  useEffect(() => {
    if (!scene) return;
    const show = ({ coords }: GeolocationPosition) => {
      const here: LonLat = [coords.longitude, coords.latitude];
      if (!contains(LIMITS, here)) {
        setWhere("away");
        return;
      }
      setWhere("shown");
      scene.setShapes("me", [pointShape(here, {})]);
      const { clientWidth = 0, clientHeight = 0 } = holder.current ?? {};
      scene.goTo(here, 14.5, paddingFor(clientWidth, clientHeight, false));
    };
    const stop = onTold("locate", () => {
      if (!navigator.geolocation) return setWhere("refused");
      setWhere("asking");
      navigator.geolocation.getCurrentPosition(show, () => setWhere("refused"), {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 30_000,
      });
    });
    return () => {
      stop();
      setWhere("off");
    };
  }, [scene, holder]);
}
