"use client";

import { usePathname } from "next/navigation";
import { OnTimeBar } from "../lines/OnTimeBar";
import { Controls } from "./Controls";
import { Credits } from "./Credits";
import { Filters } from "./Filters";
import { Legend } from "./Legend";

/**
 * What floats over the map in a wide window. The map's own panel has the filters and the on-time figure,
 * so they are left out there.
 */
export function MapFloats() {
  const onMap = usePathname() === "/map";
  return (
    <div className="hidden wide:block">
      {!onMap && (
        <div className="glass-map fixed! top-[18px] right-[18px] z-10 rounded-[19px]! p-[5px]">
          <Filters chipClass="border-transparent" />
        </div>
      )}
      <div className={`fixed right-[18px] z-10 ${onMap ? "top-[18px]" : "top-[88px]"}`}>
        <Controls />
      </div>
      <section
        aria-label="Colours"
        className="glass-map fixed! right-[18px] bottom-[18px] z-10 grid w-[330px] gap-3 rounded-[24px]! p-[15px]"
      >
        <Legend />
        {!onMap && (
          <div className="border-line border-t">
            <OnTimeBar />
          </div>
        )}
      </section>
      <Credits className="fixed! bottom-[18px] left-[568px] z-10" />
    </div>
  );
}
