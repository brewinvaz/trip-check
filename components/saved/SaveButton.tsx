"use client";

import { useState } from "react";
import { MOST_SAVED, type SavedPlace, useSaved } from "@/lib/client/saved";
import { Icon } from "../Icon";
import { pill } from "../places/pill";

export type { SavedPlace };

/** Saves or removes a place. It is kept in this browser. */
export function SaveButton(place: SavedPlace) {
  const { has, full, toggle } = useSaved();
  const [refused, setRefused] = useState(false);
  const on = has(place);
  const word = refused && full ? `${MOST_SAVED} is the most` : "Save";
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        setRefused(full && !on);
        toggle(place);
      }}
      className={`${pill} min-w-[90px] ${on ? "picked" : ""}`}
    >
      <Icon name="star" size={17} className={on ? "fill-current" : ""} />
      <span aria-live="polite">{on ? "Saved" : word}</span>
      <span className="sr-only">{place.name}</span>
    </button>
  );
}
