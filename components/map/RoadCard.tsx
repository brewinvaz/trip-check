"use client";

import { useLive } from "@/lib/client/useLive";
import { clock, dayAndMonth } from "@/lib/time";
import { Icon } from "../Icon";
import { Note } from "../ui";
import { ROADS_EVERY, type RoadsAnswer } from "./useRoads";

/** One road closure that was tapped on the map: where, why and until when. */
export function RoadCard({ id }: { id: string }) {
  const { data, error } = useLive<RoadsAnswer>("/api/roads", ROADS_EVERY);
  const road = data?.roads.find((one) => one.id === id);
  if (error) return <Note>{error.message}</Note>;
  if (!data) return <div className="shimmer h-[92px]" role="status" aria-label="Loading" />;
  if (data.feed.state !== "live")
    return <Note>We can't get the city's road closures right now. We'll keep trying.</Note>;
  if (!road) return <Note>This closure is over. The road should be open again.</Note>;
  return (
    <div className="grid gap-2">
      <div className="flex min-h-8 items-center gap-2.5 pr-11">
        <Icon name="road" className="text-slow" />
        <h2 className="min-w-0 truncate font-semibold text-[17px]">{road.road}</h2>
      </div>
      {road.place && <p>{road.place}</p>}
      <p>{road.reason ?? "The city doesn't say why."}</p>
      <p className="text-mute text-sm">
        {road.endsAt
          ? `Closed until ${dayAndMonth(road.endsAt)}, ${clock(road.endsAt)}`
          : "The city doesn't say when it opens again."}
      </p>
    </div>
  );
}
