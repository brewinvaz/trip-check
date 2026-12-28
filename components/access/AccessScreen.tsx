"use client";

import Link from "next/link";
import { useState } from "react";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { MINUTE } from "@/lib/time";
import type { AlertsAnswer, Station } from "@/lib/types";
import { Arrow } from "../Arrow";
import { whenOf } from "../alerts/words";
import { Icon } from "../Icon";
import {
  Card,
  Empty,
  Failed,
  FeedNote,
  Input,
  LineDot,
  Loading,
  Mark,
  PageHeader,
  Segments,
} from "../ui";
import { type Outage, outagesOf, stepFreeAt } from "./access";
import { STEP_FREE } from "./StepFreeToday";

export type AccessStation = Pick<Station, "id" | "name" | "lineIds" | "platforms">;
type View = "out" | "stations";

export function AccessScreen({
  stations,
  alerts,
  now,
}: {
  stations: AccessStation[];
  alerts?: AlertsAnswer;
  now: number;
}) {
  const [view, setView] = useState<View>("out");
  const { data, error, refresh } = useLive<AlertsAnswer>("/api/alerts", MINUTE, alerts);
  const time = useNow(30_000, now);
  const live = data?.feed.state === "live";
  const names = Object.fromEntries(stations.map(({ id, name }) => [id, name]));
  return (
    <>
      <PageHeader title="Elevators and step-free stations" back="/alerts" />
      <Segments
        label="Show"
        value={view}
        options={[
          { value: "out", label: "Out of service" },
          { value: "stations", label: "Stations" },
        ]}
        onChange={setView}
      />
      {error && <Failed error={error.message} onRetry={refresh} />}
      {data && <FeedNote feed={data.feed} what="alerts" />}
      {!data && !error && <Loading rows={6} />}
      {view === "stations" && <Stations stations={stations} alerts={data} />}
      {view === "out" && data && live && (
        <Outages outages={outagesOf(data.active, names)} now={time} />
      )}
    </>
  );
}

function Outages({ outages, now }: { outages: Outage[]; now: number }) {
  const groups = [
    {
      name: "Elevators",
      none: "No elevator is out right now",
      of: outages.filter((o) => o.elevator),
    },
    {
      name: "Escalators",
      none: "No escalator is out right now",
      of: outages.filter((o) => !o.elevator),
    },
  ];
  return groups.map(({ name, none, of }) =>
    of.length ? (
      <Card key={name} className="pb-2!">
        <h2 className="font-semibold text-base">
          {name} <span className="font-normal text-mute tabular-nums">{of.length}</span>
        </h2>
        <ul className="mt-1 list-none divide-y divide-line p-0">
          {of.map(({ id, stationId, station, detail, alert }) => (
            <li key={id} className={`grid gap-0.5 py-2.5 ${stationId ? "opens" : ""}`}>
              <div className="flex min-h-8 items-center gap-2 font-medium">
                {stationId ? (
                  <Link
                    href={`/stations/${stationId}`}
                    className="opener flex-1 text-ink no-underline"
                  >
                    {station}
                  </Link>
                ) : (
                  <span className="flex-1">{station}</span>
                )}
                <Lines ids={alert.routeIds} />
                {stationId && <Icon name="next" size={16} className="text-mute" />}
              </div>
              <p className="text-sm">{detail}</p>
              <p className="text-mute text-sm">{whenOf(alert, now)}</p>
            </li>
          ))}
        </ul>
      </Card>
    ) : (
      <Empty key={name} title={none} />
    ),
  );
}

function Stations({
  stations,
  alerts,
}: {
  stations: AccessStation[];
  alerts: AlertsAnswer | null;
}) {
  const [text, setText] = useState("");
  const wanted = text.trim().toLowerCase();
  const found = stations.filter(({ name }) => name.toLowerCase().includes(wanted));
  return (
    <Card>
      <Input
        type="search"
        aria-label="Find a station"
        placeholder="Find a station"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <ul className="mt-2 list-none divide-y divide-line p-0">
        {found.map((station) => {
          const { word, tone } = STEP_FREE[stepFreeAt(station, alerts)];
          return (
            <li key={station.id}>
              <Link
                href={`/stations/${station.id}`}
                prefetch={false}
                className="opens -mx-2 flex min-h-12 items-center gap-2.5 rounded-xl px-2 text-ink no-underline"
              >
                <Lines ids={station.lineIds} />
                <span className="min-w-0 flex-1">{station.name}</span>
                {tone === "ok" ? (
                  <Mark icon="check" tone="ok">
                    {word}
                  </Mark>
                ) : tone === "bad" ? (
                  <Mark icon="warning" tone="bad">
                    {word}
                  </Mark>
                ) : (
                  <Mark icon="lift">{word}</Mark>
                )}
                <Arrow />
              </Link>
            </li>
          );
        })}
      </ul>
      {!found.length && (
        <p className="py-3 text-mute">No station fits that. Try part of its name.</p>
      )}
    </Card>
  );
}

const Lines = ({ ids }: { ids: string[] }) => (
  <span className="flex flex-none gap-1">
    {ids.map((id) => (
      <LineDot key={id} id={id} size={24} />
    ))}
  </span>
);
