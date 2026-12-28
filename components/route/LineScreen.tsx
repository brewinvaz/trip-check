"use client";

import { useState } from "react";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { lineOf } from "@/lib/lines";
import { MINUTE } from "@/lib/time";
import type { AlertsAnswer, Direction, Line, LineStatus, RouteHours, Station } from "@/lib/types";
import { LINE_STATES, statusOf } from "../lines/states";
import { useMapFocus } from "../map/focus";
import { SaveButton } from "../saved/SaveButton";
import { ButtonLink, Card, LineDot, PageHeader, Status } from "../ui";
import { DirectionSwitch } from "./DirectionSwitch";
import { HoursCard } from "./HoursCard";
import type { DayPart } from "./hours";
import { Disruptions, OtherAlerts, useRouteAlerts } from "./RouteAlerts";
import { StationList } from "./StationList";

export type LineStation = Pick<Station, "id" | "name" | "lineIds">;

export function LineScreen({
  line,
  stations,
  statuses,
  alerts: firstAlerts,
  hours,
  day,
  direction: firstDirection,
  now,
}: {
  line: Line;
  /** In order, as direction 0 passes them. */
  stations: LineStation[];
  statuses?: LineStatus[];
  alerts?: AlertsAnswer;
  hours: RouteHours[] | null;
  day: DayPart[];
  direction: Direction;
  now: number;
}) {
  const [direction, setDirection] = useState<Direction>(firstDirection);
  const { data } = useLive<LineStatus[]>("/api/lines", MINUTE, statuses);
  const alerts = useRouteAlerts(line.id, firstAlerts);
  const time = useNow(30_000, now);
  useMapFocus({ routes: [{ id: line.id, mode: "subway" }] });

  const name = lineOf(line.id)?.name ?? line.name;
  const names = Object.fromEntries(stations.map((station) => [station.id, station.name]));
  const status = statusOf(line.id, data);
  const { word, tone } = LINE_STATES[status.state];
  const shared = { alerts, now: time, names };
  return (
    <>
      <PageHeader title={`Line ${line.id} ${name}`} back="/routes">
        <SaveButton kind="route" id={line.id} name={`Line ${line.id} ${name}`} />
      </PageHeader>
      {/* The cards below say what is wrong, so this one would only repeat them. */}
      {!alerts?.disruptions.length && (
        <Card tone={status.state === "disrupted" ? "bad" : undefined}>
          <div className="flex items-center gap-3">
            <LineDot id={line.id} />
            <div className="grid min-w-0 flex-1 gap-1 pl-1">
              <Status tone={tone}>{word}</Status>
              <p className="text-sm">
                {status.reason ??
                  (status.state === "unknown"
                    ? "The TTC's alerts aren't up to date, so we don't know. We'll keep trying."
                    : "No disruptions on this line right now.")}
              </p>
            </div>
          </div>
        </Card>
      )}
      <Disruptions {...shared} />
      <DirectionSwitch
        options={([0, 1] as const).map((id) => ({ id, label: `To ${line.towards[id]}` }))}
        value={direction}
        onChange={setDirection}
      />
      <HoursCard hours={hours} day={day} direction={direction} />
      <ButtonLink kind="quiet" href={`/map?route=${line.id}`} className="wide:hidden">
        See it on the map
      </ButtonLink>
      <StationList
        line={line}
        towards={line.towards[direction]}
        stations={direction === 0 ? stations : stations.toReversed()}
        alerts={alerts}
      />
      <OtherAlerts {...shared} />
    </>
  );
}
