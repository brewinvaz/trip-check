"use client";

import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import type { Scene } from "@/lib/map/scene";
import { boxAround, paddingFor, startView } from "@/lib/map/view";
import type { LonLat, Network } from "@/lib/types";
import type { Focus } from "./focus";
import { onTold } from "./state";

/** Moves the map once to what the screen is about, and whenever someone asks for it. */
export function useCamera({
  scene,
  holder,
  focus,
  network,
  at,
}: {
  scene: Scene | null;
  holder: RefObject<HTMLDivElement | null>;
  focus: Focus;
  network: Network | null;
  at: LonLat | null;
}): void {
  const shown = useRef("");
  const key = JSON.stringify(focus);
  const empty = key === "{}";
  const ready = Boolean(at ?? focus.at ?? (network && focus.routes?.length));

  const size = () => {
    const { clientWidth = 0, clientHeight = 0 } = holder.current ?? {};
    return { width: clientWidth, padding: paddingFor(clientWidth, clientHeight, !empty) };
  };

  /** False when there is nothing to look at. */
  const look = useEffectEvent((): boolean => {
    const { padding } = size();
    if (!scene) return false;
    if (at && focus.follow) scene.startFollowing(at, padding);
    else if (at) scene.goTo(at, 14.2, padding);
    else {
      const ids = focus.routes?.map(({ id }) => id) ?? [];
      const shapes = [
        ...(network?.lines.filter(({ id }) => ids.includes(id)).map(({ shape }) => shape) ?? []),
        ...(network?.routes.filter(({ id }) => ids.includes(id)).flatMap((r) => r.shapes) ?? []),
      ];
      const box = boxAround(shapes);
      if (box) scene.show(box, padding);
      else if (focus.at) scene.goTo(focus.at, 14.2, padding);
      else return false;
    }
    return true;
  });

  useEffect(() => {
    if (!scene || !ready || shown.current === key) return;
    shown.current = key;
    look();
  }, [scene, ready, key]);

  useEffect(() => {
    if (empty) shown.current = "";
  }, [empty]);

  const fit = useEffectEvent(() => {
    const { width, padding } = size();
    if (!look()) scene?.goToView(startView(width), padding);
  });
  useEffect(() => onTold("fit", fit), []);

  const resize = useEffectEvent(() => scene?.setPadding(size().padding));
  useEffect(() => {
    if (!holder.current) return;
    const watch = new ResizeObserver(() => resize());
    watch.observe(holder.current);
    return () => watch.disconnect();
  }, [holder]);
}
