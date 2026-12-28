"use client";

import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { AlertsAnswer, Station, StationAnswer } from "@/lib/types";
import { StepFreeToday } from "../access/StepFreeToday";
import { useMapFocus } from "../map/focus";
import { SaveButton } from "../saved/SaveButton";
import { Failed, Loading, PageHeader } from "../ui";
import { Connections } from "./Connections";
import { Docks, type DocksAnswer } from "./Docks";
import { PlaceAlerts } from "./PlaceAlerts";
import { PlaceLinks } from "./PlaceLinks";
import { isLeaving, leaving, stationName } from "./stations";
import { Trains, TrainsWaiting } from "./Trains";

export function StationScreen({
  station,
  initial,
  alerts,
  docks,
  drawnAt,
}: {
  station: Station;
  initial?: StationAnswer;
  alerts?: AlertsAnswer;
  docks?: DocksAnswer;
  drawnAt: number;
}) {
  const { id, lineIds, stopIds } = station;
  const name = stationName(station.name);
  const path = `/api/stations/${encodeURIComponent(id)}`;
  const { data, error, refresh } = useLive<StationAnswer>(path, 15_000, initial);
  const news = useLive<AlertsAnswer>("/api/alerts", 60_000, alerts);
  const now = useNow(5_000, drawnAt);
  useMapFocus({
    stationId: id,
    routes: lineIds.map((line) => ({ id: line, mode: "subway" })),
    at: [station.lon, station.lat],
  });

  const stepFree = <StepFreeToday station={station} alerts={news.data} />;
  return (
    <>
      <PageHeader title={name} back="/search">
        <SaveButton kind="station" id={id} name={name} />
      </PageHeader>
      {!data && error && <Failed error={error.message} onRetry={refresh} />}
      {!data &&
        !error &&
        lineIds.map((line) => (
          <TrainsWaiting
            key={line}
            lineId={line}
            platforms={station.platforms.filter(
              (platform) => platform.lineId === line && isLeaving(platform, station),
            )}
          />
        ))}
      {data &&
        lineIds.map((line) => (
          <Trains
            key={line}
            lineId={line}
            trains={leaving(data.trains, station).filter(
              ({ platform }) => platform.lineId === line,
            )}
            now={now}
          />
        ))}
      {/* Alerts that come late go under it, so that it stays where it is. */}
      {!alerts && stepFree}
      <PlaceAlerts
        answer={news.data}
        page={`/stations/${id}`}
        now={now}
        here={{
          routeIds: [...lineIds, ...(data?.routes.map((route) => route.id) ?? [])],
          stopIds,
          stationIds: [id],
        }}
      />
      {alerts && stepFree}
      {data && <Connections routes={data.routes} stops={data.stops} />}
      {!data && !error && stopIds.length > 0 && <Loading />}
      <PlaceLinks kind="station" id={id} name={name} />
      <Docks lat={station.lat} lon={station.lon} initial={docks} />
    </>
  );
}
