"use client";

import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { lineOf } from "@/lib/lines";
import { MINUTE } from "@/lib/time";
import type { AlertsAnswer, Direction, Line, LineStatus, RouteHours, Station } from "@/lib/types";
import { LINE_STATES, statusOf } from "../lines/states";
import { useMapFocus } from "../map/focus";
import { SaveButton } from "../saved/SaveButton";
import { Card, LineDot, PageHeader, Status } from "../ui";
import { DirectionSwitch } from "./DirectionSwitch";
import { HoursCard } from "./HoursCard";
import type { DayPart } from "./hours";
import { LineTrains } from "./LineTrains";
import { Disruptions, OtherAlerts, useRouteAlerts } from "./RouteAlerts";
import { RouteLinks } from "./RouteLinks";
import { StationList } from "./StationList";
import { useDirection } from "./useDirection";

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
  const [direction, setDirection] = useDirection(firstDirection);
  const { data } = useLive<LineStatus[]>("/api/lines", MINUTE, statuses);
  const alerts = useRouteAlerts(line.id, firstAlerts);
  const time = useNow(30_000, now);
  useMapFocus({ routes: [{ id: line.id, mode: "subway" }] });

  const title = `Line ${line.id} ${lineOf(line.id)?.name ?? line.name}`;
  const names = Object.fromEntries(stations.map((station) => [station.id, station.name]));
  const status = statusOf(line.id, data);
  const { word, tone } = LINE_STATES[status.state];
  const shared = { alerts, now: time, names, here: `/routes/${line.id}` };
  return (
    <>
      <PageHeader title={title} back="/routes">
        <SaveButton kind="route" id={line.id} name={title} />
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
      {alerts?.feed.state === "live" && <Disruptions {...shared} />}
      <DirectionSwitch
        options={([0, 1] as const).map((id) => ({ id, label: `To ${line.towards[id]}` }))}
        value={direction}
        onChange={setDirection}
      />
      <HoursCard hours={hours} day={day} direction={direction} />
      <RouteLinks id={line.id} name={title} />
      <LineTrains line={line} />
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
