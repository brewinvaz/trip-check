"use client";

import { useEffect, useEffectEvent } from "react";
import { Icon } from "../Icon";
import { Legend } from "./Legend";

/** What the map shows and in which colours. It opens over the buttons beside the map. */
export function OptionsPanel({ onClose }: { onClose: () => void }) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", leave);
    return () => document.removeEventListener("keydown", leave);
  }, []);
  return (
    <section
      aria-label="Map options"
      className="glass-map absolute! top-0 right-0 z-10 grid w-[min(330px,calc(100vw-32px))] gap-3 p-4 pt-2 wide:hidden"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-[17px]">Colour by</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="-mr-2 grid size-11 place-items-center text-mute"
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      <Legend />
    </section>
  );
}
