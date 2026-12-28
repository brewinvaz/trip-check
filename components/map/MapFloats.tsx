"use client";

import { Controls } from "./Controls";
import { Credits } from "./Credits";
import { Filters } from "./Filters";

/** What floats over the map in a wide window, whatever the panel shows. */
export function MapFloats() {
  return (
    <div className="hidden wide:block">
      <div className="glass-map fixed top-[18px] right-[18px] z-10 rounded-[19px]! p-[5px]">
        <Filters chipClass="border-transparent" />
      </div>
      <div className="fixed top-[88px] right-[18px] z-10">
        <Controls />
      </div>
      <Credits className="fixed! bottom-[18px] left-[568px] z-10" />
    </div>
  );
}
