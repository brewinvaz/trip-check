import { type DockCount, type DockPlace, readDocks } from "@/lib/feeds/docks";
import { DOWN, statusAt } from "@/lib/feeds/status";
import { shared } from "@/lib/server/cache";
import type { Dock, FeedStatus } from "@/lib/types";
import { download, report } from "./source";

const MINUTE = 60_000;
/** It counts once a minute. */
const FRESH = 5 * MINUTE;

async function list<T>(name: string): Promise<{ madeAt: number; rows: T[] }> {
  const answer = await download(`https://tor.publicbikesystem.net/ube/gbfs/v1/en/${name}`);
  const body = (await answer.json()) as { last_updated?: number; data?: { stations?: T[] } };
  if (!Array.isArray(body.data?.stations)) throw new Error(`no stations in ${name}`);
  return { madeAt: (body.last_updated ?? 0) * 1000, rows: body.data.stations };
}

/** Bike Share Toronto. Its places hardly ever change, so that longer list is kept for an hour. */
export const getDocks = (): Promise<{ feed: FeedStatus; docks: Dock[] }> =>
  shared("docks", MINUTE, async () => {
    try {
      const [places, counts] = await Promise.all([
        shared("dock-places", 60 * MINUTE, () => list<DockPlace>("station_information")),
        list<DockCount>("station_status"),
      ]);
      const feed = statusAt(counts.madeAt, FRESH, Date.now());
      return { feed, docks: feed.state === "live" ? readDocks(places.rows, counts.rows) : [] };
    } catch (error) {
      report("docks", error);
      return { feed: DOWN, docks: [] };
    }
  });
