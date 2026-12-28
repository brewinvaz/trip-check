import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Card, RouteBadge, Status, VERDICTS } from "@/components/ui";
import { aboutClock, clockOf, departures, leaveLines, scheduledText } from "@/lib/client/words";
import { clock, shortClock } from "@/lib/time";
import type { CommuteAnswer, Verdict } from "@/lib/types";
import { Next } from "../ui";
import { TripRibbon } from "./TripRibbon";

/** The answer, large enough to read at arm's length, then why, then the trip. */
export function VerdictCard({
  answer: { commute, verdict },
  now,
  href,
  children,
}: {
  answer: CommuteAnswer;
  now: number;
  /** Where the commute's name leads. Leave it out on its own screen. */
  href?: string;
  children?: ReactNode;
}) {
  const { tone, word } = VERDICTS[verdict.level];
  const later = scheduledText(verdict, now);
  const [leave, then] = leaveLines(verdict, commute, now);
  return (
    <Card tone={tone} className={`p-[22px] ${href ? "opens" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <Status tone={tone}>{word}</Status>
        {href ? (
          <Link
            href={href}
            className="opener flex min-w-0 items-center gap-0.5 font-semibold text-sm text-teal no-underline"
          >
            <span className="truncate">{commute.name}</span>
            <Icon name="next" size={17} />
          </Link>
        ) : (
          <span className="text-[13.5px] text-mute">Checked {clock(verdict.checkedAt)}</span>
        )}
      </div>
      <div aria-live="polite">
        <h2 className="mt-4 mb-2 text-balance font-semibold text-[32px] leading-[1.06] tracking-[-.035em]">
          {verdict.headline}
        </h2>
        <div className="grid gap-1.5 text-pretty">
          {verdict.reasons.map((reason) => (
            <p key={reason} className="wrap-anywhere">
              {reason}
            </p>
          ))}
          {later && <p>{later}</p>}
          {leave && <p className={then ? "font-medium" : ""}>{keepTogether(leave)}</p>}
          {then && <p className="text-mute">{keepTogether(then)}</p>}
        </div>
      </div>
      <div className="mt-5">
        <TripRibbon steps={commute.steps} rides={verdict.rides} />
        <Ends verdict={verdict} start={commute.start} />
      </div>
      <Notes notes={verdict.notes} short={Boolean(href)} />
      {children}
    </Card>
  );
}

/** "13 min early" stays on one line. */
const keepTogether = (text: string) =>
  text.replace(/(\d+) min (early|late)/, "$1\u00a0min\u00a0$2");

function Ends({ verdict: { arrival, active }, start }: { verdict: Verdict; start: string }) {
  return (
    <div className="mt-2 flex justify-between text-[13.5px] text-mute tabular-nums">
      <span>
        {arrival ? shortClock(arrival.leaveAt) : active ? "Now" : clockOf(start).slice(0, -3)}
      </span>
      <span>{arrival ? aboutClock(arrival.arriveAt) : "Can't say when"}</span>
    </div>
  );
}

/** Home has room for two. The rest are on the commute's own screen. */
const SHORT = 2;

/** Slow zones and elevators. They sit under the answer because they don't change it. */
function Notes({ notes, short }: { notes: string[]; short: boolean }) {
  if (notes.length === 0) return null;
  const shown = short ? notes.slice(0, SHORT) : notes;
  return (
    <ul className="mt-4 grid list-none gap-2 border-line border-t p-0 pt-3.5 text-[13.5px]">
      {shown.map((note) => (
        <li key={note} className="flex gap-2 text-mute">
          <Icon name="warning" size={15} className="mt-0.5 text-slow" />
          <span className={`min-w-0 text-pretty ${short ? "line-clamp-2" : ""}`}>{note}</span>
        </li>
      ))}
      {shown.length < notes.length && (
        <li className="pl-[23px] font-medium text-mute">{notes.length - shown.length} more</li>
      )}
    </ul>
  );
}

/** The first ride's next departures: "25  2  then 9, 17 min  Don Mills Rd". */
export function NextUp({ verdict }: { verdict: Verdict }) {
  const [ride] = verdict.rides;
  if (!ride) return null;
  const { step, fromName, next, trouble } = ride;
  const times = departures(next, verdict.checkedAt);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-2 border-line border-t pt-4 tabular-nums">
      <RouteBadge id={step.routeId} mode={step.mode} />
      {times ? (
        <span
          className={`flex min-w-0 flex-none items-baseline gap-3 ${trouble === "disrupted" ? "text-mute" : ""}`}
        >
          <b className="font-semibold text-[30px] leading-none tracking-[-.04em]">
            <Next value={times.first} />
          </b>
          <span className="text-mute">{times.later ?? times.unit}</span>
        </span>
      ) : (
        <span className="text-mute">
          {verdict.level === "not_running" ? "Nothing coming" : "No live times"}
        </span>
      )}
      <span className="line-clamp-2 min-w-0 flex-1 basis-[100px] min-[400px]:text-right text-[13.5px] text-mute leading-snug">
        {fromName}
      </span>
    </div>
  );
}
