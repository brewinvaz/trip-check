"use client";

import { useLive } from "@/lib/client/useLive";
import { MINUTE } from "@/lib/time";
import type { Alert, AlertsAnswer } from "@/lib/types";
import { AlertCard } from "../alerts/AlertCard";
import { SlowZones } from "../alerts/SlowZones";
import { sortAlerts } from "../alerts/sort";
import { FeedNote } from "../ui";

const LOST: AlertsAnswer = {
  feed: { state: "down", updatedAt: null },
  active: [],
  upcoming: [],
};

/** The alerts for one route. What disrupts it goes at the top of the screen, and the rest lower. */
export function useRouteAlerts(routeId: string, initial: AlertsAnswer | undefined) {
  const { data, error } = useLive<AlertsAnswer>("/api/alerts", MINUTE, initial);
  // Without this, losing the connection would look the same as having no alerts.
  const answer = data ?? (error ? LOST : null);
  if (!answer) return null;
  const { feed, active, upcoming } = answer;
  const ours = (alerts: Alert[]) => alerts.filter(({ routeIds }) => routeIds.includes(routeId));
  return { feed, ...sortAlerts({ feed, active: ours(active), upcoming: ours(upcoming) }, "all") };
}
export type OurAlerts = ReturnType<typeof useRouteAlerts>;

type Props = {
  alerts: OurAlerts;
  now: number;
  names?: Record<string, string>;
  /** This route's own page, so its alerts don't open it again. */
  here: string;
};

export function Disruptions({ alerts, now, names, here }: Props) {
  if (!alerts) return null;
  if (alerts.feed.state !== "live") return <FeedNote feed={alerts.feed} what="alerts" />;
  return alerts.disruptions.map((alert) => (
    <AlertCard key={alert.id} alert={alert} now={now} names={names} here={here} />
  ));
}

export function OtherAlerts({ alerts, now, names, here }: Props) {
  if (!alerts) return null;
  const { slowZones, notices, upcoming } = alerts;
  return (
    <>
      <SlowZones alerts={slowZones} now={now} names={names} here={here} />
      {[...notices, ...upcoming].map((alert) => (
        <AlertCard key={alert.id} alert={alert} now={now} names={names} here={here} />
      ))}
    </>
  );
}
