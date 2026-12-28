import Link from "next/link";
import { Arrow } from "@/components/Arrow";
import { Mark, Status } from "@/components/ui";
import { departures, shortTowards } from "@/lib/client/words";
import type { RideReport, Verdict } from "@/lib/types";
import { Next } from "../ui";
import { RideMark } from "./RideMark";

/** One ride of a trip: where from, where to, and what is coming, or what is wrong with it. */
export function RideRow({ ride, verdict }: { ride: RideReport; verdict: Verdict }) {
  const { step, fromName, toName, towards, trouble } = ride;
  const subway = step.mode === "subway";
  const first = ride === verdict.rides[0];
  const times = departures(ride.next, verdict.checkedAt);
  return (
    <div className="opens -mx-2 flex min-h-12 items-center gap-3 rounded-xl px-2">
      <span className="flex min-w-[34px] flex-none justify-center">
        <RideMark {...step} />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={`/${subway ? "stations" : "stops"}/${step.fromId}`}
          className="opener font-medium text-ink no-underline"
        >
          {fromName}
          {subway && `, towards ${shortTowards(towards)}`}
        </Link>
        <p className="text-[13.5px] text-mute">to {toName}</p>
        {trouble === "slower" && (
          <Mark icon="warning" tone="slow">
            Slower
          </Mark>
        )}
        {trouble === "disrupted" && times && (
          <p className="text-[13.5px] text-mute">
            {[`${times.first} ${times.unit}`.trim(), times.later].filter(Boolean).join(", ")}
          </p>
        )}
      </div>
      {trouble === "disrupted" ? (
        <Status tone="bad">Disrupted</Status>
      ) : (
        <Coming ride={ride} verdict={verdict} first={first} />
      )}
      <Arrow className="-ml-1" />
    </div>
  );
}

/** Later rides count from when you'd get there, so they say so. */
function Coming({
  ride: { next, every },
  verdict: { checkedAt, level },
  first,
}: {
  ride: RideReport;
  verdict: Verdict;
  first: boolean;
}) {
  const times = departures(next, checkedAt);
  if (!times)
    return (
      <span className="max-w-[38%] flex-none text-right text-[13.5px] text-mute">
        {every
          ? `about every ${Math.round(every)}\u00a0min`
          : level === "not_running"
            ? "Nothing coming"
            : "No live times"}
      </span>
    );
  return (
    <span className="flex-none text-right tabular-nums">
      <b className="font-semibold text-[23px] leading-none tracking-[-.04em]">
        <Next value={times.first} />
      </b>
      {times.unit && <span className="text-[13.5px] text-mute"> {times.unit}</span>}
      {times.later && <span className="block text-[13.5px] text-mute">{times.later}</span>}
      {!first && <span className="block text-[13px] text-mute">when you get there</span>}
    </span>
  );
}
