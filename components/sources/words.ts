import { ago, dayAndMonth, toronto } from "@/lib/time";
import type { FeedStatus } from "@/lib/types";
import type { Tone } from "../ui";

/** What to say about one source: a word, its colour, and when it last updated. */
export function sourceText({ state, updatedAt }: FeedStatus, now: number) {
  const word = { live: "Live", stale: "Out of date", down: "Not answering" }[state];
  const tone: Tone = state === "live" ? "ok" : "slow";
  // Train times are asked for only when someone looks at a station.
  if (!updatedAt && state === "stale")
    return { word: "Not asked yet", tone: "mute" as Tone, updated: "No update yet" };
  if (!updatedAt) return { word, tone, updated: "No update yet" };
  const sameDay = toronto(updatedAt).date === toronto(now).date;
  const day = sameDay ? "" : ` on ${dayAndMonth(updatedAt)}`;
  return { word, tone, updated: `Updated ${ago(updatedAt, now)}${day}` };
}
