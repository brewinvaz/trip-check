import type { AlertsAnswer, TrainTimes } from "@/lib/types";
import type { IconName } from "../Icon";
import type { Tone } from "../ui";

/** The next train of the first two directions that have one, soonest first. */
export function nextTrains(trains: TrainTimes[], most = 2) {
  return trains
    .flatMap(({ platform, feed, minutes }) =>
      feed.state === "live" && minutes[0] !== undefined
        ? [{ lineId: platform.lineId, towards: platform.towards, minutes: minutes[0] }]
        : [],
    )
    .sort((a, b) => a.minutes - b.minutes)
    .slice(0, most);
}

/** How a bus or streetcar route is running, from its alerts. */
export function routeStatus(
  answer: AlertsAnswer | null,
  routeId: string,
): { tone: Tone; icon: IconName; word: string } {
  if (answer?.feed.state !== "live") return { tone: "mute", icon: "warning", word: "Can't tell" };
  const trouble = answer.active.filter(
    (alert) => alert.disruption && alert.routeIds.includes(routeId),
  );
  if (trouble.some(({ kind }) => kind === "closure" || kind === "bypass"))
    return { tone: "bad", icon: "warning", word: "Disrupted" };
  if (trouble.some(({ kind }) => kind === "detour"))
    return { tone: "slow", icon: "warning", word: "Detour" };
  if (trouble.length > 0) return { tone: "slow", icon: "warning", word: "Delay" };
  return { tone: "ok", icon: "check", word: "No delays or detours" };
}
