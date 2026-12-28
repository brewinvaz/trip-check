"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { OtherWayCard } from "@/components/commutes/OtherWayCard";
import { NextUp, VerdictCard } from "@/components/commutes/VerdictCard";
import { Icon } from "@/components/Icon";
import { useMapFocus } from "@/components/map/focus";
import { ButtonLink, Failed, Loading } from "@/components/ui";
import { useMood } from "@/lib/client/mood";
import { useLive } from "@/lib/client/useLive";
import type { CommuteAnswer } from "@/lib/types";
import { CommuteCard } from "./CommuteCard";
import { FirstCommute } from "./Welcome";

const EVERY = 20_000;

/** The commute that is on, or on soonest, gets the large answer. The others get a line each. */
export function Commutes({ initial, now }: { initial: CommuteAnswer[] | undefined; now: number }) {
  const router = useRouter();
  const { data, error, refresh } = useLive<CommuteAnswer[]>("/api/commutes", EVERY, initial);
  const [first, ...others] = data ?? [];
  useMood(first?.verdict.level === "disrupted");
  useMapFocus(
    first
      ? { routes: first.verdict.rides.map(({ step }) => ({ id: step.routeId, mode: step.mode })) }
      : null,
  );

  // The session ended while the page was open, so the server draws the signed-out page.
  const signedOut = error?.status === 401;
  useEffect(() => {
    if (signedOut) router.refresh();
  }, [signedOut, router]);

  if (error) return <Failed error={error.message} onRetry={refresh} />;
  if (!data) return <Loading rows={7} height={448} />;
  if (!first) return <FirstCommute />;
  return (
    <>
      <VerdictCard answer={first} now={now} href={`/commutes/${first.commute.id}`}>
        <NextUp verdict={first.verdict} />
      </VerdictCard>
      <OtherWayCard verdict={first.verdict} now={now} />
      {others.map((answer) => (
        <CommuteCard key={answer.commute.id} answer={answer} now={now} />
      ))}
      <ButtonLink href="/commutes/new" kind="quiet" className="w-full">
        <Icon name="plus" size={19} />
        Add another commute
      </ButtonLink>
    </>
  );
}
