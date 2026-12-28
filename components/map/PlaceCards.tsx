"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { type Loaded, useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { lineOf } from "@/lib/lines";
import { clock, minutesUntil } from "@/lib/time";
import type { RouteAnswer, StationAnswer, StopAnswer } from "@/lib/types";
import { Arrow } from "../Arrow";
import {
  ButtonLink,
  Crowding,
  Failed,
  FeedNote,
  Lateness,
  LineDot,
  Minutes,
  Note,
  RouteBadge,
  Row,
} from "../ui";

interface Props<T> {
  id: string;
  initial?: T | null;
  now: number;
  /** All of it, and not only as much as fits over a phone's map. A wide window always shows it all. */
  every: boolean;
}

const rest = (hidden: boolean) => (hidden ? "hidden wide:list-item" : "");

function Title({ start, children }: { start?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center gap-2.5 pr-11">
      {start}
      <h2 className="min-w-0 truncate font-semibold text-[17px]">{children}</h2>
    </div>
  );
}

function Waiting<T>({ loaded }: { loaded: Loaded<T> }) {
  if (loaded.error?.status === 404)
    return <Note title={loaded.error.message}>Choose another one on the map.</Note>;
  if (loaded.error) return <Failed error={loaded.error.message} onRetry={loaded.refresh} />;
  return <div className="shimmer h-[180px]" role="status" aria-label="Loading" />;
}

export function RouteCard({ id, initial, every }: Props<RouteAnswer>) {
  const loaded = useLive<RouteAnswer>(`/api/routes/${encodeURIComponent(id)}`, undefined, initial);
  if (!loaded.data) return <Waiting loaded={loaded} />;
  const { route, paths } = loaded.data;
  const line = lineOf(id);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <Title
        start={
          line ? <LineDot id={id} size={30} /> : <RouteBadge id={route.id} mode={route.mode} />
        }
      >
        {route.name}
      </Title>
      <ul className="list-none divide-y divide-line p-0 empty:hidden">
        {paths.map((path, n) => (
          <li key={`${path.directionId} ${path.towards}`} className={rest(!every && n > 1)}>
            <Row title={`Towards ${path.towards}`} detail={path.name} />
          </li>
        ))}
      </ul>
      {line && (
        <p className="text-[13.5px] text-mute">
          Trains with a ring are where we think they are, from the times at each station.
        </p>
      )}
      <ButtonLink href={`/routes/${encodeURIComponent(id)}`}>
        {line ? "See this line" : "See this route"}
      </ButtonLink>
    </div>
  );
}

export function StopCard({ id, initial, now, every }: Props<StopAnswer>) {
  const loaded = useLive<StopAnswer>(`/api/stops/${encodeURIComponent(id)}`, 15_000, initial);
  const clockNow = useNow(10_000, now);
  if (!loaded.data) return <Waiting loaded={loaded} />;
  const { stop, feed, arrivals } = loaded.data;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <Title>{stop.name}</Title>
      <FeedNote feed={feed} what="arrival times" />
      {feed.state === "live" && !arrivals.length && (
        <p className="text-mute">Nothing is coming in the next while.</p>
      )}
      <ul className="list-none divide-y divide-line p-0 empty:hidden">
        {arrivals.slice(0, 6).map((arrival, n) => (
          <li key={arrival.tripId} className={`py-1.5 ${rest(!every && n > 1)}`}>
            <Link
              href={
                arrival.vehicleId
                  ? `/vehicles/${encodeURIComponent(arrival.vehicleId)}`
                  : `/routes/${arrival.routeId}`
              }
              className="opens -mx-2 block rounded-xl px-2 text-ink no-underline"
            >
              <Row
                start={<RouteBadge id={arrival.routeId} mode={arrival.mode} />}
                title={`Towards ${arrival.towards}`}
                detail={
                  <>
                    <Crowding level={arrival.crowding} />
                    <Lateness seconds={arrival.lateness} />
                  </>
                }
                end={
                  <span className="flex flex-none items-center gap-2">
                    <Minutes value={minutesUntil(arrival.at, clockNow)} at={clock(arrival.at)} />
                    <Arrow />
                  </span>
                }
              />
            </Link>
          </li>
        ))}
      </ul>
      <ButtonLink href={`/stops/${encodeURIComponent(id)}`}>See this stop</ButtonLink>
    </div>
  );
}

export function StationCard({ id, initial, every }: Props<StationAnswer>) {
  const loaded = useLive<StationAnswer>(`/api/stations/${encodeURIComponent(id)}`, 30_000, initial);
  if (!loaded.data) return <Waiting loaded={loaded} />;
  const { station, trains } = loaded.data;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <Title start={station.lineIds.map((line) => <LineDot key={line} id={line} size={30} />)}>
        {station.name}
      </Title>
      <ul className="list-none divide-y divide-line p-0 empty:hidden">
        {trains.map(({ platform, feed, minutes }, n) => (
          <li key={platform.code} className={rest(!every && n > 1)}>
            <Row
              start={<LineDot id={platform.lineId} size={26} />}
              title={`Towards ${platform.towards}`}
              end={
                <span className="font-semibold tabular-nums">
                  {feed.state === "live" && minutes.length
                    ? `${minutes
                        .slice(0, 3)
                        .map((minute) => (minute < 1 ? "Due" : minute))
                        .join(", ")} min`
                    : "No live times"}
                </span>
              }
            />
          </li>
        ))}
      </ul>
      <ButtonLink href={`/stations/${encodeURIComponent(id)}`}>See this station</ButtonLink>
    </div>
  );
}
