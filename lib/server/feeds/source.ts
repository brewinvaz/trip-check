import { decode, type Entity } from "@/lib/feeds/gtfs";
import { DOWN, statusAt } from "@/lib/feeds/status";
import type { FeedStatus } from "@/lib/types";

const TIMEOUT = 8_000;

export async function download(url: string): Promise<Response> {
  const answer = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer;
}

export function report(what: string, error: unknown): void {
  console.error(`feed ${what}:`, error instanceof Error ? error.message : error);
}

/** One of the TTC's realtime feeds. It never throws, and old entities are left out. */
export async function realtime(
  name: "vehicles" | "trips" | "alerts",
  maxAge: number,
): Promise<{ feed: FeedStatus; entities: Entity[] }> {
  try {
    const answer = await download(`https://bustime.ttc.ca/gtfsrt/${name}`);
    const { madeAt, entities } = decode(new Uint8Array(await answer.arrayBuffer()));
    const feed = statusAt(madeAt, maxAge, Date.now());
    return { feed, entities: feed.state === "live" ? entities : [] };
  } catch (error) {
    report(name, error);
    return { feed: DOWN, entities: [] };
  }
}
