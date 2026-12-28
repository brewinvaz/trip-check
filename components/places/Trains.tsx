import { lineOf } from "@/lib/lines";
import type { TrainTimes } from "@/lib/types";
import { Card, FeedNote, LineDot, Source } from "../ui";
import { isOvernight } from "./arrivals";

/** "2 6 11 min", the first one big. */
function Next({ minutes }: { minutes: number[] }) {
  const [first = 0, ...later] = [...new Set(minutes)].slice(0, 4);
  return (
    <p className="flex items-baseline gap-4 tabular-nums tracking-[-.04em]">
      <b className="font-semibold text-[44px] leading-none">{first < 1 ? "Due" : first}</b>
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
    <Card className="grid gap-4">
      <h2 className="flex items-center gap-2.5 font-semibold text-[16px]">
        <LineDot id={lineId} />
        {lineOf(lineId)?.name}
      </h2>
      {allOut ? (
        <FeedNote feed={oldest.feed} what="train times" />
      ) : (
        trains.map(({ platform, feed, minutes }) => (
          <section
            key={platform.code}
            className="grid gap-2.5 border-line not-first-of-type:border-t not-first-of-type:pt-4"
          >
            <h3 className="font-semibold text-[15px]">Towards {platform.towards}</h3>
            {feed.state !== "live" && <FeedNote feed={feed} what="train times" />}
            {feed.state === "live" &&
              (minutes.length > 0 ? (
                <Next minutes={minutes} />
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
