"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { NotificationsRow } from "@/components/account/NotificationsRow";
import { AlertCard } from "@/components/alerts/AlertCard";
import { Icon } from "@/components/Icon";
import { useMapFocus } from "@/components/map/focus";
import { pill } from "@/components/places/pill";
import { ButtonLink, Failed, FeedNote, Loading, PageHeader } from "@/components/ui";
import { useMood } from "@/lib/client/mood";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { Commute, CommuteAlerts, CommuteAnswer } from "@/lib/types";
import { EditOrDelete } from "./DeleteCommute";
import { OtherWayCard } from "./OtherWayCard";
import { RemindCard } from "./RemindCard";
import { TripSteps } from "./TripSteps";
import { VerdictCard } from "./VerdictCard";

const EVERY = 20_000;

/** One commute in full: the answer, each ride, and the alerts behind it. */
export function CommuteScreen({
  commute,
  initial,
  alerts,
  now: drawnAt,
}: {
  commute: Commute;
  initial: CommuteAnswer | null | undefined;
  alerts: CommuteAlerts | null | undefined;
  now: number;
}) {
  const router = useRouter();
  const now = useNow(10_000, drawnAt);
  const path = `/api/commutes/${commute.id}`;
  const { data, error, refresh } = useLive<CommuteAnswer>(path, EVERY, initial);
  const behind = useLive<CommuteAlerts>(`${path}/alerts`, EVERY, alerts);
  useMood(data?.verdict.level === "disrupted");
  useMapFocus({
    routes: commute.steps.flatMap((step) =>
      step.kind === "ride" ? { id: step.routeId, mode: step.mode } : [],
    ),
  });

  // Signed out, or deleted somewhere else: the server says which.
  const left = error?.status === 401 || error?.status === 404;
  useEffect(() => {
    if (left) router.refresh();
  }, [left, router]);

  return (
    <>
      <PageHeader title={data?.commute.name ?? commute.name} back="/">
        <Link href={`/commutes/${commute.id}/edit`} className={`${pill} no-underline`}>
          <Icon name="edit" size={17} />
          Edit
        </Link>
      </PageHeader>
      {error && <Failed error={error.message} onRetry={refresh} />}
      {!data && !error && (
        <>
          <Loading rows={7} height={370} />
          <Loading rows={3} height={52 + commute.steps.length * 78} />
        </>
      )}
      {data && (
        <>
          <VerdictCard answer={data} now={now} />
          <OtherWayCard verdict={data.verdict} now={now} />
          <TripSteps answer={data} />
        </>
      )}
      {behind.data && <FeedNote feed={behind.data.feed} what="alerts" />}
      {behind.data?.alerts.map((alert) => (
        <AlertCard key={alert.id} alert={alert} now={now} />
      ))}
      <RemindCard commute={commute} />
      <NotificationsRow start={commute.start} end={commute.end} />
      <ButtonLink href={`/commutes/new?back=${commute.id}`} kind="quiet">
        Plan the way back
      </ButtonLink>
      <EditOrDelete commute={commute} />
    </>
  );
}
