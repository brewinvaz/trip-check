"use client";

import { useLive } from "@/lib/client/useLive";
import { MINUTE } from "@/lib/time";
import { Icon } from "../Icon";
import { Note } from "../ui";
import type { DocksAnswer } from "./useDocks";

const Count = ({ value, name }: { value: number; name: string }) => (
  <p className="inner flex min-w-max flex-1 items-baseline gap-2 px-3.5 py-2.5">
    <b className="font-semibold text-[30px] tabular-nums leading-none tracking-[-.04em]">{value}</b>
    <span className="text-mute">{name}</span>
  </p>
);

/** One Bike Share dock that was tapped on the map. */
export function DockCard({ id }: { id: string }) {
  const { data, error } = useLive<DocksAnswer>("/api/docks", MINUTE);
  const dock = data?.docks.find((one) => one.id === id);
  if (error) return <Note>{error.message}</Note>;
  if (!data) return <div className="shimmer h-[92px]" role="status" aria-label="Loading" />;
  if (data.feed.state !== "live")
    return <Note>We can't get the bikes and free docks right now. We'll keep trying.</Note>;
  if (!dock) return <Note>We can't find that dock. Choose another one on the map.</Note>;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex min-h-8 items-center gap-2.5 pr-11">
        <Icon name="bike" className="text-teal" />
        <h2 className="min-w-0 truncate font-semibold text-[17px]">{dock.name}</h2>
      </div>
      <div className="flex flex-wrap gap-2">
        <Count value={dock.bikes} name={dock.bikes === 1 ? "bike" : "bikes"} />
        <Count value={dock.docks} name={dock.docks === 1 ? "free dock" : "free docks"} />
      </div>
    </div>
  );
}
