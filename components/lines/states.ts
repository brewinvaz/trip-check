import { lineOf } from "@/lib/lines";
import type { LineStatus } from "@/lib/types";
import type { IconName } from "../Icon";
import type { Tone } from "../ui";

export const LINE_STATES: Record<
  LineStatus["state"],
  { word: string; tone: Tone; icon: IconName }
> = {
  normal: { word: "Normal", tone: "ok", icon: "check" },
  slow_zones: { word: "Slow zones", tone: "slow", icon: "warning" },
  disrupted: { word: "Disrupted", tone: "bad", icon: "warning" },
  unknown: { word: "Can't tell", tone: "mute", icon: "clock" },
};

/** A line that the answer leaves out is one we can't tell about, never a normal one. */
export function statusOf(lineId: string, answer: LineStatus[] | null): LineStatus {
  return (
    answer?.find((status) => status.lineId === lineId) ?? {
      lineId,
      state: "unknown",
      reason: null,
    }
  );
}

/** How the lines are doing, in one sentence. */
export function summaryOf(statuses: LineStatus[]): string {
  const ids = (state: LineStatus["state"]) =>
    statuses.filter((status) => status.state === state).map(({ lineId }) => lineId);
  const disrupted = ids("disrupted");
  const [only = ""] = disrupted;
  if (disrupted.length === 1) return `Line ${only} ${lineOf(only)?.name ?? ""} is disrupted`;
  if (disrupted.length)
    return `Lines ${disrupted.slice(0, -1).join(", ")} and ${disrupted.at(-1)} are disrupted`;
  const unknown = ids("unknown").length;
  if (unknown === statuses.length) return "We can't check the lines right now";
  return unknown ? "We can't check every line right now" : "No disruptions right now";
}
