import { ago, dayAndMonth, toronto } from "@/lib/time";
import type { FeedStatus } from "@/lib/types";
import type { Tone } from "../ui";

/** What to say about one source: a word, its colour, and when it last updated. */
export function sourceText(id: string, { state, updatedAt }: FeedStatus, now: number) {
  // Train times are asked for only when someone looks at a station, so old ones aren't a fault.
  const quiet = id === "trains" && state === "stale";
  const word = quiet
    ? "Not asked lately"
    : { live: "Live", stale: "Out of date", down: "Not answering" }[state];
  const tone: Tone = quiet ? "mute" : state === "live" ? "ok" : "slow";
  if (!updatedAt) return { word, tone, updated: "No update yet" };
  const sameDay = toronto(updatedAt).date === toronto(now).date;
  const day = sameDay ? "" : ` on ${dayAndMonth(updatedAt)}`;
  return { word, tone, updated: `Updated ${ago(updatedAt, now)}${day}` };
}
