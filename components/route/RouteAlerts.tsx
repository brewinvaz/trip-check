"use client";

import { useLive } from "@/lib/client/useLive";
import { MINUTE } from "@/lib/time";
import type { AlertsAnswer } from "@/lib/types";
import { AlertCard } from "../alerts/AlertCard";
import { SlowZones } from "../alerts/SlowZones";
import { sortAlerts } from "../alerts/sort";
import { FeedNote } from "../ui";

/** The alerts for one route. What disrupts it goes at the top of the screen, and the rest lower. */
export function useRouteAlerts(routeId: string, initial: AlertsAnswer | undefined) {
  const { data } = useLive<AlertsAnswer>("/api/alerts", MINUTE, initial);
  if (!data) return null;
  const ours = {
    feed: data.feed,
    active: data.active.filter((alert) => alert.routeIds.includes(routeId)),
    upcoming: data.upcoming.filter((alert) => alert.routeIds.includes(routeId)),
  };
  return { feed: data.feed, ...sortAlerts(ours, "all") };
}
export type OurAlerts = ReturnType<typeof useRouteAlerts>;

type Props = { alerts: OurAlerts; now: number; names?: Record<string, string> };

export function Disruptions({ alerts, now, names }: Props) {
  return alerts?.disruptions.map((alert) => (
    <AlertCard key={alert.id} alert={alert} now={now} names={names} />
  ));
}

export function OtherAlerts({ alerts, now, names }: Props) {
  if (!alerts) return null;
  if (alerts.feed.state !== "live") return <FeedNote feed={alerts.feed} what="alerts" />;
  const { slowZones, notices, upcoming } = alerts;
  return (
    <>
      <SlowZones alerts={slowZones} now={now} names={names} />
      {[...notices, ...upcoming].map((alert) => (
        <AlertCard key={alert.id} alert={alert} now={now} names={names} />
      ))}
    </>
  );
}
