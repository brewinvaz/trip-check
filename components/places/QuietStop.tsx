import type { FeedStatus, Scheduled } from "@/lib/types";
import { Card, Source } from "../ui";
import { clockOrDay, quietReason } from "./arrivals";

/** Said when the live feed works and has nothing for this stop. */
export function QuietStop({
  scheduled,
  feed,
  now,
}: {
  scheduled: Scheduled[];
  feed: FeedStatus;
  now: number;
}) {
  const quiet = quietReason(scheduled, now);
  const first = quiet.first && `the ${quiet.first.routeId} at ${clockOrDay(quiet.first.at, now)}`;
  const said = {
    overnight: ["No overnight service here", first && `The first trip is ${first}.`],
    later: ["Nothing is coming right now", first && `The next scheduled trip is ${first}.`],
    "no-live": [
      "No live times right now",
      "The TTC isn't tracking anything on its way here. These times are from the timetable.",
    ],
    nothing: ["Nothing is coming", "No trips are planned here soon. Try another stop close by."],
  }[quiet.kind];
  return (
    <Card className="grid gap-2 p-5">
      <h2 className="font-semibold text-[17px]">{said[0]}</h2>
      {said[1] && <p className="text-mute">{said[1]}</p>}
      <Source feed={feed} now={now} />
    </Card>
  );
}
