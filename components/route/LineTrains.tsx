"use client";

import Link from "next/link";
import { useState } from "react";
import { useLive } from "@/lib/client/useLive";
import type { Line, TrainsAnswer } from "@/lib/types";
import { Card } from "../ui";

/** The trains of a line as links, for people who can't tap them on the map. */
export function LineTrains({ line }: { line: Line }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useLive<TrainsAnswer>(open ? "/api/trains" : null, 15_000);
  const live = data?.feed.state === "live" ? data.trains : null;
  const trains = live?.filter(({ lineId }) => lineId === line.id);
  return (
    <Card>
      <details className="-my-2" onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-sm text-teal">
          Trains on this line now
        </summary>
        <p className="mt-2 text-mute text-sm">
          Where trains are is an estimate, from the times at each station.
        </p>
        {!data && !error && (
          <div className="shimmer my-2 h-12" role="status" aria-label="Loading" />
        )}
        {(error || (data && !trains?.length)) && (
          <p className="py-2">We can't tell where the trains are right now.</p>
        )}
        <ul className="list-none divide-y divide-line p-0 empty:hidden">
          {trains?.map(({ id, directionId, nextStation }) => (
            <li key={id}>
              <Link
                href={`/map?train=${encodeURIComponent(id)}`}
                className="grid min-h-13 content-center text-ink no-underline"
              >
                {nextStation ? `Next station ${nextStation}` : "At the end of the line"}
                <span className="text-[13.5px] text-mute">Towards {line.towards[directionId]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
