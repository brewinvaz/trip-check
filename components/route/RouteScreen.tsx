"use client";

import { useState } from "react";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type {
  AlertsAnswer,
  Direction,
  RouteAnswer,
  RouteHours,
  RouteLive,
  Vehicle,
} from "@/lib/types";
import { useMapFocus } from "../map/focus";
import { SaveButton } from "../saved/SaveButton";
import { ButtonLink, Card, Failed, Loading, PageHeader } from "../ui";
import { DirectionSwitch } from "./DirectionSwitch";
import { HoursCard } from "./HoursCard";
import type { DayPart } from "./hours";
import { Disruptions, OtherAlerts, useRouteAlerts } from "./RouteAlerts";
import { SpacingCard } from "./SpacingCard";
import { StopList } from "./StopList";

export function RouteScreen({
  answer,
  live,
  alerts: firstAlerts,
  hours,
  day,
  direction: firstDirection,
  now,
}: {
  answer: RouteAnswer;
  live?: RouteLive;
  hours: RouteHours[] | null;
  day: DayPart[];
  alerts?: AlertsAnswer;
  direction: Direction;
  now: number;
}) {
  const { route, paths, stops } = answer;
  const [direction, setDirection] = useState<Direction>(firstDirection);
  const path = paths.find(({ directionId }) => directionId === direction) ?? paths[0];
  const { data, error, refresh } = useLive<RouteLive>(`/api/routes/${route.id}/live`, 15_000, live);
  const alerts = useRouteAlerts(route.id, firstAlerts);
  const time = useNow(5000, now);
  useMapFocus({ routes: [{ id: route.id, mode: route.mode }] });

  const title = `${route.id} ${route.name}`;
  const sameName = new Set(paths.map(({ name }) => name)).size < paths.length;
  return (
    <>
      <PageHeader title={title} back="/routes">
        <SaveButton kind="route" id={route.id} name={title} />
      </PageHeader>
      <DirectionSwitch
        options={paths.map(({ directionId, name, towards }) => ({
          id: directionId,
          label: sameName ? `To ${towards}` : name,
        }))}
        value={path?.directionId ?? direction}
        onChange={setDirection}
      />
      <Disruptions alerts={alerts} now={time} />
      {error && <Failed error={error.message} onRetry={refresh} />}
      {!data && !error && <Loading rows={5} />}
      {!path && (
        <Card>
          <p>This route has no trips in the timetable right now. Check the alerts for why.</p>
        </Card>
      )}
      {path && data && (
        <SpacingCard
          feed={data.feed}
          spacing={data.spacing.find(({ directionId }) => directionId === path.directionId)}
          mode={route.mode}
          ends={[stops[path.stopIds[0] ?? ""]?.name ?? "", path.towards]}
          stops={stops}
          now={time}
        />
      )}
      {path && <HoursCard hours={hours} day={day} direction={path.directionId} />}
      <ButtonLink kind="quiet" href={`/map?route=${route.id}`} className="wide:hidden">
        See it on the map
      </ButtonLink>
      {path && (
        <StopList
          key={path.directionId}
          route={route}
          path={path}
          stops={stops}
          vehiclesAt={vehiclesByStop(data, path.directionId)}
        />
      )}
      <OtherAlerts alerts={alerts} now={time} />
    </>
  );
}

function vehiclesByStop(live: RouteLive | null, direction: Direction): Map<string, Vehicle[]> {
  const found = new Map<string, Vehicle[]>();
  const spacing = live?.spacing.find(({ directionId }) => directionId === direction);
  for (const { id, stopId } of spacing?.vehicles ?? []) {
    const vehicle = live?.vehicles.find((one) => one.id === id);
    if (vehicle) found.set(stopId, [...(found.get(stopId) ?? []), vehicle]);
  }
  return found;
}
