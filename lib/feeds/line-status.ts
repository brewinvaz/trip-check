import { LINES } from "@/lib/lines";
import type { Alert, AlertsAnswer, LineStatus } from "@/lib/types";

/** All five lines. A disruption we know of counts even when a feed is missing, but calm news doesn't. */
export function lineStatuses({
  feed,
  active,
}: Pick<AlertsAnswer, "feed" | "active">): LineStatus[] {
  return LINES.map(({ id: lineId }): LineStatus => {
    const here = active.filter(({ routeIds }) => routeIds.includes(lineId));
    const trouble = here.find(({ disruption }) => disruption);
    if (trouble) return { lineId, state: "disrupted", reason: firstSentence(trouble) };
    if (feed.state !== "live") return { lineId, state: "unknown", reason: null };
    const slow = here.filter(({ kind }) => kind === "slow_zone");
    const [zone] = slow;
    if (!zone) return { lineId, state: "normal", reason: null };
    const reason =
      slow.length === 1 ? firstSentence(zone) : `Slower trains in ${slow.length} places`;
    return { lineId, state: "slow_zones", reason };
  });
}

const firstSentence = ({ title }: Alert) => title.split(/\. (?=[A-Z])/)[0] ?? title;
