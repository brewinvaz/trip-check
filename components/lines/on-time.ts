import type { OnTime } from "@/lib/types";

const PARTS = [
  { key: "early", word: "Early", color: "var(--car)" },
  { key: "onTime", word: "On time", color: "var(--ok)" },
  { key: "late", word: "Late", color: "var(--slow)" },
  { key: "veryLate", word: "Very late", color: "var(--bad)" },
] as const;

const count = (n: number) => n.toLocaleString("en-CA");

/** Null when there is nothing live to measure, so nobody reads a zero as a fact. */
export function onTimeText(answer: OnTime | null) {
  if (answer?.feed.state !== "live" || !answer.measured) return null;
  return {
    percent: `${Math.round((answer.onTime / answer.measured) * 100)}%`,
    of: `${count(answer.onTime)} of ${count(answer.measured)} vehicles`,
    parts: PARTS.map(({ key, word, color }) => ({
      key,
      word,
      color,
      count: answer[key],
    })),
  };
}
