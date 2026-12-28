import { Icon } from "@/components/Icon";
import { Card } from "@/components/ui";
import { daysText, timesText, walkText, withReports } from "@/lib/client/words";
import type { CommuteAnswer } from "@/lib/types";
import { RideRow } from "./RideRow";

/** The trip in order: each ride with what is coming, and each walk with its minutes. */
export function TripSteps({ answer: { commute, verdict } }: { answer: CommuteAnswer }) {
  const { steps } = commute;
  const rides = steps.filter(({ kind }) => kind === "ride").length;
  // Without a report for every ride, they can't be matched up.
  if (rides !== verdict.rides.length) return null;
  return (
    <Card className="grid grid-cols-[minmax(0,1fr)] gap-3 p-[17px]">
      <h2 className="flex flex-wrap justify-between gap-x-3 font-normal text-[13.5px] text-mute">
        <span>{daysText(commute.days)}</span>
        <span>{timesText(commute)}</span>
      </h2>
      <ol className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0">
        {withReports(steps, verdict.rides).map(({ step, report }, n) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a step's place in the trip is what it is
          <li key={n} className="border-line border-t pt-3">
            {report && <RideRow ride={report} verdict={verdict} />}
            {step.kind === "walk" && (
              <p className="flex min-h-9 items-center gap-3">
                <span className="grid w-[34px] flex-none place-items-center text-mute">
                  <Icon name="walk" />
                </span>
                <span className="wrap-anywhere min-w-0">{walkText(step, n === 0)}</span>
              </p>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
