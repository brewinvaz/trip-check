import { type Prediction, readPredictions } from "@/lib/feeds/predictions";
import { DOWN } from "@/lib/feeds/status";
import { shared } from "@/lib/server/cache";
import { feedLookup, getRoutes } from "@/lib/server/timetable";
import type { FeedStatus } from "@/lib/types";
import { report } from "./source";
import { getTripFeed } from "./trip-feed";

export const getPredictions = (): Promise<{ feed: FeedStatus; predictions: Prediction[] }> =>
  shared("predictions", 10_000, async () => {
    try {
      const [{ feed, entities }, routes, lookup] = await Promise.all([
        getTripFeed(),
        getRoutes(),
        feedLookup(),
      ]);
      const byId = new Map(routes.map((route) => [route.id, route]));
      return { feed, predictions: readPredictions(entities, byId, lookup) };
    } catch (error) {
      report("predictions", error);
      return { feed: DOWN, predictions: [] };
    }
  });
