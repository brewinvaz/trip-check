"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { SavedPlace } from "@/lib/client/saved";
import { useLive } from "@/lib/client/useLive";
import { lineOf } from "@/lib/lines";
import { minutesUntil } from "@/lib/time";
import type { AlertsAnswer, LineStatus, StationAnswer, StopAnswer } from "@/lib/types";
import { Arrow } from "../Arrow";
import { LINE_STATES } from "../lines/states";
import { clockOrDay, firstScheduled, stillComing } from "../places/arrivals";
import { leaving } from "../places/stations";
import { LineDot, Mark, RouteBadge } from "../ui";
import { nextTrains, routeStatus } from "./next";

/** The second line keeps its height while it loads, so the list never moves. */
function Line({
  place,
  busy,
  children,
}: {
  place: SavedPlace;
  busy: boolean;
  children: ReactNode;
}) {
  const folder = { stop: "stops", station: "stations", route: "routes" }[place.kind];
  return (
    <Link
      href={`/${folder}/${encodeURIComponent(place.id)}`}
      className="opens -mx-2 flex min-h-[68px] items-center gap-2 rounded-xl px-2 text-ink no-underline"
    >
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="truncate font-medium">{place.name}</span>
        <span className="flex h-7 items-center gap-4 overflow-hidden whitespace-nowrap">
          {busy ? <span className="shimmer h-4 w-40" /> : children}
        </span>
      </span>
      <Arrow />
    </Link>
  );
}

const Quiet = ({ children }: { children: ReactNode }) => (
  <span className="text-mute text-sm">{children}</span>
);

function Soon({ badge, minutes }: { badge: ReactNode; minutes: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      {badge}
      <b className="font-semibold text-[17px] tabular-nums">
        {minutes < 1 ? "Due" : minutes}
        {minutes >= 1 && <span className="font-normal text-mute text-sm"> min</span>}
      </b>
    </span>
  );
}

function SavedStop({ place, now }: { place: SavedPlace; now: number }) {
  const { data, loading } = useLive<StopAnswer>(
    `/api/stops/${encodeURIComponent(place.id)}`,
    30_000,
  );
  const next = stillComing(data?.arrivals ?? [], now).slice(0, 2);
  const later = firstScheduled(data?.scheduled ?? [], now);
  return (
    <Line place={place} busy={loading}>
      {next.map(({ tripId, routeId, mode, at }) => (
        <Soon
          key={tripId}
          badge={<RouteBadge id={routeId} mode={mode} />}
          minutes={minutesUntil(at, now)}
        />
      ))}
      {next.length === 0 && later && (
        <Mark icon="clock">
          Scheduled, {later.routeId} at {clockOrDay(later.at, now)}
        </Mark>
      )}
      {next.length === 0 && !later && (
        <Quiet>{data?.feed.state === "live" ? "Nothing coming right now" : "No live times"}</Quiet>
      )}
    </Line>
  );
}

function SavedStation({ place }: { place: SavedPlace }) {
  const { data, loading } = useLive<StationAnswer>(
    `/api/stations/${encodeURIComponent(place.id)}`,
    30_000,
  );
  const next = nextTrains(data ? leaving(data.trains, data.station) : []);
  const live = data?.trains.some(({ feed }) => feed.state === "live");
  return (
    <Line place={place} busy={loading}>
      {next.map(({ lineId, towards, minutes }) => (
        <Soon
          key={`${lineId}${towards}`}
          badge={
            <>
              <LineDot id={lineId} size={24} />
              <Quiet>{towards}</Quiet>
            </>
          }
          minutes={minutes}
        />
      ))}
      {next.length === 0 && <Quiet>{live ? "No trains right now" : "No live times"}</Quiet>}
    </Line>
  );
}

function SavedLine({ place }: { place: SavedPlace }) {
  const { data, loading } = useLive<LineStatus[]>("/api/lines", 60_000);
  const status = data?.find(({ lineId }) => lineId === place.id);
  const { icon, tone, word } = LINE_STATES[status?.state ?? "unknown"];
  return (
    <Line place={place} busy={loading}>
      <LineDot id={place.id} size={24} />
      <Mark icon={icon} tone={tone}>
        {word}
      </Mark>
    </Line>
  );
}

function SavedRoute({ place }: { place: SavedPlace }) {
  const { data, loading } = useLive<AlertsAnswer>("/api/alerts", 60_000);
  const { icon, tone, word } = routeStatus(data, place.id);
  return (
    <Line place={place} busy={loading}>
      <Mark icon={icon} tone={tone}>
        {word}
      </Mark>
    </Line>
  );
}

/** One saved place, with what is next there or how it is running. */
export function SavedRow({ place, now }: { place: SavedPlace; now: number }) {
  if (place.kind === "stop") return <SavedStop place={place} now={now} />;
  if (place.kind === "station") return <SavedStation place={place} />;
  return lineOf(place.id) ? <SavedLine place={place} /> : <SavedRoute place={place} />;
}
