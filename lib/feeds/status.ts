import type { FeedStatus } from "@/lib/types";

/** Older than this, vehicles and arrivals could mislead people. */
export const VEHICLES_FRESH = 90_000;
export const ALERTS_FRESH = 5 * 60_000;

export const DOWN: FeedStatus = { state: "down", updatedAt: null };

/** Data without a date can't be trusted to be new, so it counts as down. */
export function statusAt(madeAt: number | null, maxAge: number, now: number): FeedStatus {
  if (!madeAt || !Number.isFinite(madeAt)) return DOWN;
  return {
    state: now - madeAt > maxAge ? "stale" : "live",
    updatedAt: new Date(madeAt).toISOString(),
  };
}

const ORDER = ["live", "stale", "down"] as const;

/** An answer made from several feeds is only as good as the worst of them, and as old as the oldest. */
export function worst(first: FeedStatus, ...rest: FeedStatus[]): FeedStatus {
  return rest.reduce((a, b) => {
    const state = ORDER[Math.max(ORDER.indexOf(a.state), ORDER.indexOf(b.state))] ?? "down";
    const times = [a.updatedAt, b.updatedAt].filter((at) => at !== null).sort();
    return { state, updatedAt: times[0] ?? null };
  }, first);
}
