"use client";

import { LineStatuses } from "@/components/lines/LineStatuses";
import { SavedList } from "@/components/saved/SavedList";
import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { CommuteAnswer, LineStatus, VehicleCounts } from "@/lib/types";
import { Commutes } from "./Commutes";
import { Greeting } from "./Greeting";
import { LiveCounts } from "./LiveCounts";
import { SignedOut, WhyIMadeThis } from "./Welcome";

export interface HomeProps {
  signedIn: boolean;
  /** Each one is undefined when its source was slow, and the browser asks for it. */
  answers: CommuteAnswer[] | undefined;
  lines: LineStatus[] | undefined;
  counts: VehicleCounts | undefined;
  now: number;
}

/** The answer first, then everything else. */
export function Home({ signedIn, answers, lines, counts, now: drawnAt }: HomeProps) {
  const now = useNow(10_000, drawnAt);
  const vehicles = useLive<VehicleCounts>("/api/vehicles/count", 30_000, counts);
  return (
    <>
      <Greeting now={now} live={vehicles.data?.feed.state === "live"} />
      {signedIn ? <Commutes initial={answers} now={now} /> : <SignedOut />}
      <div className="wide:hidden">
        <LineStatuses layout="row" initial={lines} />
      </div>
      <div className="hidden wide:block">
        <LineStatuses layout="list" initial={lines} />
      </div>
      {!signedIn && <WhyIMadeThis />}
      <SavedList />
      <LiveCounts counts={vehicles.data} />
    </>
  );
}
