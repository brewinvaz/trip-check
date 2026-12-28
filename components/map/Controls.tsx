"use client";

import { Icon } from "../Icon";
import { tellMap } from "./state";

const button = "grid size-[46px] place-items-center text-ink";

/** The buttons stacked at the side of the map. */
export function Controls() {
  return (
    <div className="glass-map grid w-fit divide-y divide-line overflow-hidden rounded-[18px]!">
      <button
        type="button"
        className={button}
        aria-label="Fit the map"
        title="Fit the map"
        onClick={() => tellMap("fit")}
      >
        <Icon name="fit" />
      </button>
    </div>
  );
}
