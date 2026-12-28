"use client";

import Link from "next/link";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { clock, minutesUntil } from "@/lib/time";
import type { TrainDetail } from "@/lib/types";
import { Arrow } from "../Arrow";
import { ButtonLink, Failed, FeedNote, LineDot, Minutes, Note } from "../ui";
import { Soon } from "../vehicle/VehicleCard";

/** One train: its line, where it is going and its next stations. All of it is an estimate. */
export function TrainCard({
  id,
  initial,
  now,
  every,
}: {
  id: string;
  initial?: TrainDetail | null;
  now: number;
  /** Show all of its next stations. A wide window always does. */
  every: boolean;
}) {
  const { data, error, refresh } = useLive<TrainDetail>(
    `/api/trains/${encodeURIComponent(id)}`,
    15_000,
    initial,
  );
  const clockNow = useNow(10_000, now);
  if (error) return <Failed error={error.message} onRetry={refresh} />;
  if (!data) return <div className="shimmer h-[180px]" role="status" aria-label="Loading" />;
  if (data.feed.state !== "live") return <FeedNote feed={data.feed} what="train times" />;
  const { train, towards, next } = data;
  if (!train)
    return (
      <Note title="This train isn't on the map any more">
        It may have reached the end of its line. Choose another one on the map.
      </Note>
    );

  const [soonest] = next;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex min-h-8 items-center gap-2.5 pr-11">
        <LineDot id={train.lineId} size={30} />
        <h2 className="min-w-0 font-semibold text-[17px] leading-tight">{`Towards ${towards}`}</h2>
      </div>
      {soonest && (
        <p className="flex min-w-0 items-baseline gap-2">
          <Soon at={soonest.at} now={clockNow} />
          <span className="min-w-0 truncate">{soonest.name}</span>
        </p>
      )}
      <p className="text-[13.5px] text-mute">
        Where trains are is an estimate, from the times at each station.
      </p>
      {next.length > 1 && (
        <ol
          aria-label="Next stations"
          className={`list-none divide-y divide-line p-0 ${every ? "" : "hidden wide:block"}`}
        >
          {next.slice(1).map((station) => (
            <li key={station.stationId}>
              <Link
                href={`/stations/${encodeURIComponent(station.stationId)}`}
                className="opens -mx-2 flex min-h-13 items-center gap-3 rounded-xl px-2 text-ink no-underline"
              >
                <span className="min-w-0 flex-1">{station.name}</span>
                <Minutes value={minutesUntil(station.at, clockNow)} at={clock(station.at)} />
                <Arrow />
              </Link>
            </li>
          ))}
        </ol>
      )}
      <ButtonLink href={`/routes/${encodeURIComponent(train.lineId)}`}>See this line</ButtonLink>
    </div>
  );
}
