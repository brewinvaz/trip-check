import Link from "next/link";
import { lineOf } from "@/lib/lines";
import type { Platform, TrainTimes } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Card, FeedNote, LineDot, Next, Source } from "../ui";
import { isOvernight } from "./arrivals";

/** "2 6 11 min", the first one big. */
function Times({ minutes }: { minutes: number[] }) {
  const [first = 0, ...later] = [...new Set(minutes)].slice(0, 4);
  return (
    <p className="flex items-baseline gap-4 tabular-nums tracking-[-.04em]">
      <b className="font-semibold text-[44px] leading-none">
        <Next value={first} />
      </b>
      {later.map((value) => (
        <span key={value} className="font-medium text-[27px] text-mute leading-none">
          {value}
        </span>
      ))}
      {(first >= 1 || later.length > 0) && (
        <span className="text-[15px] text-mute tracking-normal">min</span>
      )}
    </p>
  );
}

function none(now: number): string {
  return isOvernight(now)
    ? "No trains overnight. They start again around 6 am, or 8 am on Sundays."
    : "No trains are due right now.";
}

const section = "grid gap-2.5 border-line not-first-of-type:border-t not-first-of-type:pt-4";

/** The whole card opens the line. */
function LineTitle({ id }: { id: string }) {
  return (
    <h2 className="flex items-center gap-2.5 font-semibold text-[16px]">
      <LineDot id={id} />
      <Link
        href={`/routes/${id}`}
        className="opener flex flex-1 items-center justify-between gap-2 text-ink no-underline"
      >
        {lineOf(id)?.name}
        <Arrow />
      </Link>
    </h2>
  );
}

/** As tall as the times that replace it, so nothing below it moves. */
export function TrainsWaiting({ lineId, platforms }: { lineId: string; platforms: Platform[] }) {
  return (
    <Card className="opens grid gap-4">
      <LineTitle id={lineId} />
      {platforms.map(({ code, towards }) => (
        <section key={code} className={section}>
          <h3 className="font-semibold text-[15px]">Towards {towards}</h3>
          <span className="shimmer h-11 w-40" />
        </section>
      ))}
      <span role="status" className="h-5 text-[13px] text-mute">
        Loading
      </span>
    </Card>
  );
}

/** The next trains of one line at a station, by direction. */
export function Trains({
  lineId,
  trains,
  now,
}: {
  lineId: string;
  trains: TrainTimes[];
  now: number;
}) {
  const oldest = trains.find(({ feed }) => feed.state !== "live") ?? trains[0];
  const allOut = trains.every(({ feed }) => feed.state !== "live");
  if (!oldest) return null;
  return (
    <Card className="opens grid gap-4">
      <LineTitle id={lineId} />
      {allOut ? (
        <FeedNote feed={oldest.feed} what="train times" />
      ) : (
        trains.map(({ platform, feed, minutes }) => (
          <section key={platform.code} className={section}>
            <h3 className="font-semibold text-[15px]">Towards {platform.towards}</h3>
            {feed.state !== "live" && <FeedNote feed={feed} what="train times" />}
            {feed.state === "live" &&
              (minutes.length > 0 ? (
                <Times minutes={minutes} />
              ) : (
                <p className="text-mute">{none(now)}</p>
              ))}
          </section>
        ))
      )}
      {!allOut && <Source feed={oldest.feed} now={now} />}
    </Card>
  );
}
