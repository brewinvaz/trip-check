import { type CityClosure, newestChange, readRoads } from "@/lib/feeds/roads";
import { DOWN, statusAt } from "@/lib/feeds/status";
import { shared } from "@/lib/server/cache";
import type { FeedStatus, RoadClosure } from "@/lib/types";
import { download, report } from "./source";

const URL = "https://secure.toronto.ca/opendata/cart/road_restrictions/v3?format=json";
const EVERY = 5 * 60_000;
/** Nothing changes in the list on some long weekends. */
const FRESH = 4 * 24 * 60 * 60_000;

/** The City of Toronto's road restrictions. */
export const getRoads = (): Promise<{ feed: FeedStatus; roads: RoadClosure[] }> =>
  shared("roads", EVERY, async () => {
    try {
      const body = (await (await download(URL)).json()) as { Closure?: CityClosure[] };
      if (!Array.isArray(body.Closure)) throw new Error("no closures in the answer");
      const now = Date.now();
      const feed = statusAt(newestChange(body.Closure), FRESH, now);
      return { feed, roads: feed.state === "live" ? readRoads(body.Closure, now) : [] };
    } catch (error) {
      report("roads", error);
      return { feed: DOWN, roads: [] };
    }
  });
