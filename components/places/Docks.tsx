"use client";

import Link from "next/link";
import { useLive } from "@/lib/client/useLive";
import type { Dock, FeedStatus } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Card, Note, Row } from "../ui";
import { bikeShare } from "./dock-ring";

export interface DocksAnswer {
  feed: FeedStatus;
  docks: Dock[];
}

const ROUND = 2 * Math.PI * 16;

/** A ring that fills with the share of bikes, and how many there are inside it. */
export function DockRing({ dock }: { dock: Dock }) {
  return (
    <span className="relative grid size-11 flex-none place-items-center">
      <svg aria-hidden="true" viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke="var(--idle)"
          strokeWidth="5"
          opacity=".28"
        />
        {dock.bikes > 0 && (
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="var(--teal)"
            strokeWidth="5"
            strokeDasharray={`${bikeShare(dock) * ROUND} ${ROUND}`}
          />
        )}
      </svg>
      <b aria-hidden="true" className="font-semibold text-sm tabular-nums">
        {dock.bikes}
      </b>
    </span>
  );
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Up to three Bike Share docks close to a stop or station. Nothing when there are none. */
export function Docks({ lat, lon, initial }: { lat: number; lon: number; initial?: DocksAnswer }) {
  const { data } = useLive<DocksAnswer>(`/api/docks?lat=${lat}&lon=${lon}`, 60_000, initial);
  if (!data) return null;
  if (data.feed.state !== "live")
    return <Note>We can't tell how many bikes are close by right now. We'll keep trying.</Note>;
  if (data.docks.length === 0) return null;
  return (
    <Card className="py-2">
      <h2 className="sr-only">Bike Share</h2>
      <ul className="list-none divide-y divide-line p-0">
        {data.docks.map((dock) => (
          <li key={dock.id}>
            <Link
              href={`/map?dock=${encodeURIComponent(dock.id)}`}
              className="opens -mx-2 block rounded-xl px-2 py-1.5 text-ink no-underline"
            >
              <Row
                start={<DockRing dock={dock} />}
                title={dock.name.replace(" / ", " at ")}
                detail={`Bike Share, ${count(dock.bikes, "bike")} and ${count(dock.docks, "free dock")}`}
                end={
                  <span className="flex flex-none items-center gap-2 text-mute text-sm tabular-nums">
                    {dock.metres} m
                    <Arrow />
                  </span>
                }
              />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
