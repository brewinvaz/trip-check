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
