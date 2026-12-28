import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Card, RouteBadge } from "@/components/ui";
import { otherWayText } from "@/lib/client/words";
import { MINUTE } from "@/lib/time";
import type { Verdict } from "@/lib/types";

/** What else goes there when a ride is hit. It opens the stop where you'd get on. */
export function OtherWayCard({
  verdict: { level, otherWay },
  now,
}: {
  verdict: Verdict;
  now: number;
}) {
  if (level !== "disrupted" && level !== "not_running") return null;
  // An answer kept on a phone without a connection can be about one that has left.
  if (!otherWay || Date.parse(otherWay.departs) + MINUTE <= now)
    return (
      <Card className="px-[18px] py-4">
        <p className="text-mute">We don't see a better way right now.</p>
      </Card>
    );
  const { routeId, mode, from } = otherWay;
  const { take, off, times } = otherWayText(otherWay);
  return (
    <Card className="opens grid gap-2.5 px-[18px] py-4">
      <div className="flex items-center gap-2.5">
        <RouteBadge id={routeId} mode={mode} />
        <h2 className="min-w-0 flex-1 font-semibold text-base">
          <Link href={`/stops/${from.id}`} className="opener text-ink no-underline">
            Another way
          </Link>
        </h2>
        <Icon name="next" size={14} className="text-mute" />
      </div>
      <div className="grid gap-1 text-pretty">
        <p>{take}</p>
        <p>{off}</p>
        <p className="font-semibold tabular-nums">{times}</p>
      </div>
    </Card>
  );
}
