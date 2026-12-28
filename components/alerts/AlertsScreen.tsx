"use client";

import { useState } from "react";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import { MINUTE } from "@/lib/time";
import type { Alert, AlertsAnswer, Mode } from "@/lib/types";
import {
  Card,
  Chip,
  Empty,
  Failed,
  FeedNote,
  Loading,
  PageHeader,
  Row,
  Status,
  TextLink,
} from "../ui";
import { AlertCard } from "./AlertCard";
import { SlowZones } from "./SlowZones";
import { sortAlerts } from "./sort";

type Filter = Mode | "all";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "subway", label: "Subway" },
  { value: "streetcar", label: "Streetcar" },
  { value: "bus", label: "Bus" },
];

export function AlertsScreen({
  initial,
  names,
  now,
}: {
  initial?: AlertsAnswer;
  names: Record<string, string>;
  now: number;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const { data, error, refresh } = useLive<AlertsAnswer>("/api/alerts", MINUTE, initial);
  const time = useNow(30_000, now);
  const live = data?.feed.state === "live";

  return (
    <>
      <PageHeader title="Alerts">
        {data && (
          <Status tone={live ? "ok" : "slow"} className="text-ink!">
            {live ? "Live" : "Not live"}
          </Status>
        )}
      </PageHeader>
      <fieldset aria-label="Show" className="m-0 flex flex-wrap gap-2 p-0">
        {FILTERS.map(({ value, label }) => (
          <Chip key={value} on={filter === value} onClick={() => setFilter(value)}>
            {label}
          </Chip>
        ))}
      </fieldset>
      {error && <Failed error={error.message} onRetry={refresh} />}
      {!data && !error && [0, 1, 2, 3, 4, 5].map((n) => <Loading key={n} />)}
      {data && !live && <FeedNote feed={data.feed} what="alerts" />}
      {data && live && <Alerts answer={data} filter={filter} names={names} now={time} />}
      <Card className="opens">
        <Row
          title="Elevators and step-free stations"
          detail="Which stations work without stairs today"
          end={
            <TextLink href="/access" className="opener min-w-11 justify-end">
              Open
            </TextLink>
          }
        />
      </Card>
    </>
  );
}

function Alerts({
  answer,
  filter,
  names,
  now,
}: {
  answer: AlertsAnswer;
  filter: Filter;
  names: Record<string, string>;
  now: number;
}) {
  const { disruptions, slowZones, notices, upcoming } = sortAlerts(answer, filter);
  const card = (alert: Alert) => <AlertCard key={alert.id} {...{ alert, names, now }} />;
  return (
    <>
      {disruptions.length ? (
        disruptions.map(card)
      ) : (
        <Empty title={`No ${filter === "all" ? "" : `${filter} `}disruptions right now`}>
          We check the TTC's alerts every minute.
        </Empty>
      )}
      <SlowZones alerts={slowZones} names={names} now={now} />
      {notices.length > 0 && <Heading>Also good to know</Heading>}
      {notices.map(card)}
      {upcoming.length > 0 && <Heading>Coming up</Heading>}
      {upcoming.map(card)}
    </>
  );
}

const Heading = ({ children }: { children: string }) => (
  <h2 className="glass justify-self-start rounded-full! px-4 py-2 font-semibold text-[15px]">
    {children}
  </h2>
);
