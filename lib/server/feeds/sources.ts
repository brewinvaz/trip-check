import type { FeedStatus } from "@/lib/types";
import { getAlertFeeds } from "./alerts";
import { getDocks } from "./docks";
import { getNextTrainStatus } from "./next-trains";
import { getRoads } from "./roads";
import { getTripFeed } from "./trip-feed";
import { getVehicles } from "./vehicles";

export interface Source {
  id: string;
  name: string;
  what: string;
  feed: FeedStatus;
}

/** Every live source, and when it last updated. */
export async function getSources(): Promise<Source[]> {
  const [vehicles, trips, alerts, docks, roads] = await Promise.all([
    getVehicles(),
    getTripFeed(),
    getAlertFeeds(),
    getDocks(),
    getRoads(),
  ]);
  return [
    {
      id: "vehicles",
      name: "TTC vehicles",
      what: "Where buses and streetcars are, and how full",
      feed: vehicles.feed,
    },
    {
      id: "arrivals",
      name: "TTC arrivals",
      what: "When buses and streetcars reach each stop",
      feed: trips.feed,
    },
    {
      id: "trains",
      name: "TTC next trains",
      what: "When trains reach each platform. We ask only when someone looks",
      feed: getNextTrainStatus(),
    },
    {
      id: "alerts",
      name: "TTC service alerts",
      what: "Closures, detours, slow zones and elevators",
      feed: alerts.service,
    },
    {
      id: "bus-alerts",
      name: "TTC alerts on buses",
      what: "Detours and delays, as buses show them",
      feed: alerts.buses,
    },
    {
      id: "docks",
      name: "Bike Share Toronto",
      what: "Bikes and free docks",
      feed: docks.feed,
    },
    {
      id: "roads",
      name: "City of Toronto roads",
      what: "Roads that are closed or blocked now",
      feed: roads.feed,
    },
  ];
}
