"use client";

import type { FeedStatus } from "@/lib/types";
import { FeedNote, Note } from "../ui";
import { useWhere } from "./state";

/** The one thing worth saying over the map right now, on glass. Nothing when all is well. */
export function MapNotice({
  broken,
  problem,
  feed,
}: {
  /** This browser can't draw the map. */
  broken: boolean;
  problem?: string;
  feed?: FeedStatus;
}) {
  const where = useWhere();
  return (
    <div className="glass-map rounded-[18px]! empty:hidden">
      {broken ? (
        <Note title="The map can't be drawn here">
          This browser can't show it. Search for your route or stop instead.
        </Note>
      ) : problem ? (
        <Note>{problem}</Note>
      ) : where === "refused" ? (
        <Note title="We can't tell where you are">
          Allow location for this site in your browser, then tap the button again.
        </Note>
      ) : where === "away" ? (
        <Note>You're outside the area that this map covers.</Note>
      ) : (
        feed && <FeedNote feed={feed} what="vehicle positions" />
      )}
    </div>
  );
}
