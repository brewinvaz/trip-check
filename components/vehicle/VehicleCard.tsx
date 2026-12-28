"use client";

import type { ReactNode } from "react";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { ago, clock, MINUTE, minutesUntil } from "@/lib/time";
import type { VehicleDetail } from "@/lib/types";
import {
  ButtonLink,
  Crowding,
  Failed,
  FeedNote,
  Lateness,
  Minutes,
  Next,
  Note,
  RouteBadge,
} from "../ui";
import { nounFor, speedWords } from "./words";

/** Vehicles report about every 20 seconds, so this long without one means that it has moved on. */
const QUIET = 2 * MINUTE;

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid min-w-max gap-0.5">
      <span className="text-[13px] text-mute">{name}</span>
      <span className="flex min-h-5 items-center font-semibold text-[14px]">{children}</span>
    </div>
  );
}

/** One vehicle: where it is going, how it is doing, and its next stops. */
export function VehicleCard({
  id,
  initial,
  now,
  every,
  follow,
}: {
  id: string;
  initial?: VehicleDetail | null;
  now: number;
  /** Show all of its next stops. A wide window always does. */
  every: boolean;
  /** Offer to follow it. */
  follow: boolean;
}) {
  const { data, error, refresh } = useLive<VehicleDetail>(
    `/api/vehicles/${encodeURIComponent(id)}`,
    15_000,
    initial,
  );
  const clockNow = useNow(10_000, now);
  if (error) return <Failed error={error.message} onRetry={refresh} />;
  if (!data) return <div className="shimmer h-[212px]" role="status" aria-label="Loading" />;
  if (data.feed.state !== "live") return <FeedNote feed={data.feed} what="vehicle positions" />;
  const { vehicle, towards, next } = data;
  if (!vehicle)
    return (
      <Note title="It has stopped reporting">
        It may have finished for the day. Choose another one on the map.
      </Note>
    );

  const noun = nounFor(vehicle.mode);
  const quiet = clockNow - Date.parse(vehicle.reportedAt) > QUIET;
  const speed = speedWords(vehicle, clockNow);
  const [soonest] = next;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex min-h-8 items-center gap-2.5 pr-11">
        <RouteBadge id={vehicle.routeId} mode={vehicle.mode} />
        <h2 className="min-w-0 truncate font-semibold text-[17px]">
          {towards ? `Towards ${towards}` : `${noun[0]?.toUpperCase()}${noun.slice(1)} ${id}`}
        </h2>
      </div>
      {soonest ? (
        <p className="flex min-w-0 items-baseline gap-2">
          <Soon at={soonest.at} now={clockNow} />
          <span className="min-w-0 truncate">{soonest.name}</span>
        </p>
      ) : (
        <Note>
          {vehicle.tripId
            ? "There are no times for its next stops right now."
            : `This ${noun} isn't on a trip right now, so it may not take passengers.`}
        </Note>
      )}
      {quiet && (
        <Note>
          {`This ${noun} last said where it was ${ago(vehicle.reportedAt, clockNow)}, so it may have moved on.`}
        </Note>
      )}
      {/* Two by two, so that the card keeps its height when the speed gets too old to show. */}
      <div className="grid grid-cols-2 gap-x-5 gap-y-2.5">
        <Fact name="On board">
          {vehicle.crowding ? <Crowding level={vehicle.crowding} /> : "Not known"}
        </Fact>
        <Fact name="Timing">
          {vehicle.lateness === null ? "Not known" : <Lateness seconds={vehicle.lateness} />}
        </Fact>
        {speed && (
          <Fact name="Speed">
            <span className="tabular-nums">{speed}</span>
          </Fact>
        )}
        <Fact name="Position">
          <span className="tabular-nums">{ago(vehicle.reportedAt, clockNow)}</span>
        </Fact>
      </div>
      {next.length > 1 && (
        <ol
          aria-label="Next stops"
          className={`list-none divide-y divide-line p-0 ${every ? "" : "hidden wide:block"}`}
        >
          {next.slice(1).map((stop) => (
            <li key={stop.stopId} className="flex min-h-13 items-center gap-3">
              <span className="min-w-0 flex-1">{stop.name}</span>
              <Minutes value={minutesUntil(stop.at, clockNow)} at={clock(stop.at)} />
            </li>
          ))}
        </ol>
      )}
      {follow && (
        <ButtonLink
          href={`/vehicles/${encodeURIComponent(id)}`}
        >{`Follow this ${noun}`}</ButtonLink>
      )}
    </div>
  );
}

/** "4 min to", in large type. */
export function Soon({ at, now }: { at: string; now: number }) {
  const minutes = minutesUntil(at, now);
  return (
    <>
      <b className="font-semibold text-[44px] tabular-nums leading-none tracking-[-.04em]">
        <Next value={minutes} />
      </b>
      <span className="flex-none">{minutes < 1 ? "at" : "min to"}</span>
    </>
  );
}
