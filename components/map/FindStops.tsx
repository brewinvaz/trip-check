"use client";

import Link from "next/link";
import type { Ref } from "react";
import { middleAddress } from "@/lib/map/middle";
import { startView } from "@/lib/map/view";
import { Icon } from "../Icon";
import { useMapView } from "./middle";

const ROW = "opens flex items-center justify-between gap-3 px-[18px] text-ink no-underline";

/** Two ways to find stops: near the person, or in the middle of the map, which needs no location. */
export function FindStops({
  className = "",
  ref,
}: {
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
}) {
  const { center } = useMapView() ?? startView(0);
  return (
    <section aria-label="Find stops" className={`glass divide-y divide-line ${className}`}>
      <Link ref={ref} href="/nearby" className={`${ROW} min-h-[68px] rounded-t-[25px] py-3.5`}>
        <span>
          <b className="block font-semibold">Stops near you</b>
          <span className="text-[13.5px] text-mute">Tap to use your location</span>
        </span>
        <span className="flex flex-none items-center gap-1 font-semibold text-sm text-teal">
          Find stops
          <Icon name="next" size={17} />
        </span>
      </Link>
      {/* Not loaded ahead: the address changes each time the map comes to rest. */}
      <Link
        href={middleAddress(center)}
        prefetch={false}
        className={`${ROW} min-h-12 rounded-b-[25px] py-2.5`}
      >
        <b className="font-semibold">Stops in the middle of the map</b>
        <Icon name="next" size={17} className="text-teal" />
      </Link>
    </section>
  );
}
