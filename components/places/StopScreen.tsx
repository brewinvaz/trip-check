"use client";

import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { AlertsAnswer, Stop, StopAnswer } from "@/lib/types";
import { useMapFocus } from "../map/focus";
import { SaveButton } from "../saved/SaveButton";
import { Empty, Failed, FeedNote, Loading, PageHeader } from "../ui";
import { Arrivals } from "./Arrivals";
import { stillComing } from "./arrivals";
import { Docks, type DocksAnswer } from "./Docks";
import { PlaceAlerts } from "./PlaceAlerts";
import { PlaceLinks } from "./PlaceLinks";
import { QuietStop } from "./QuietStop";
import { ScheduledTimes } from "./ScheduledTimes";

export function StopScreen({
  stop,
  initial,
  alerts,
  docks,
  drawnAt,
}: {
  stop: Stop;
  initial?: StopAnswer;
  alerts?: AlertsAnswer;
  docks?: DocksAnswer;
  drawnAt: number;
}) {
  const { id, name, stationId } = stop;
  const path = `/api/stops/${encodeURIComponent(id)}`;
  const { data, error, refresh } = useLive<StopAnswer>(path, 15_000, initial);
  const news = useLive<AlertsAnswer>("/api/alerts", 60_000, alerts);
  const now = useNow(5_000, drawnAt);
  useMapFocus({
    stopId: id,
    routes: data?.routes.map((route) => ({ id: route.id, mode: route.mode })),
    at: [stop.lon, stop.lat],
  });

  return (
    <>
      <PageHeader title={name} back="/search">
        <SaveButton kind="stop" id={id} name={name} />
      </PageHeader>
      {data && <Times answer={data} now={now} />}
      {!data && error && <Failed error={error.message} onRetry={refresh} />}
      {!data && !error && (
        <Loading rows={5} height={80 + Math.min(4, stop.routeIds.length) * 196} />
      )}
      <PlaceAlerts
        answer={news.data}
        now={now}
        here={{
          routeIds: stop.routeIds,
          stopIds: [id],
          stationIds: stationId ? [stationId] : [],
        }}
      />
      <PlaceLinks kind="stop" id={id} name={name} stationId={stationId} />
      <Docks lat={stop.lat} lon={stop.lon} initial={docks} />
    </>
  );
}

function Times({ answer, now }: { answer: StopAnswer; now: number }) {
  const { feed, routes, scheduled } = answer;
  const arrivals = stillComing(answer.arrivals, now);
  const cancelled = (answer.cancelled ?? []).filter(({ at }) => Date.parse(at) > now);
  const list = { arrivals, cancelled, routes, feed, now };
  if (routes.length === 0)
    return <Empty title="Nothing stops here now">Search for another stop close by.</Empty>;
  return (
    <>
      <FeedNote feed={feed} what="next arrivals" />
      {feed.state === "live" &&
        (arrivals.length > 0 ? (
          <Arrivals {...list} />
        ) : (
          <>
            <QuietStop scheduled={scheduled} feed={feed} now={now} />
            {cancelled.length > 0 && <Arrivals {...list} />}
          </>
        ))}
      <ScheduledTimes scheduled={scheduled} routes={routes} now={now} />
    </>
  );
}
