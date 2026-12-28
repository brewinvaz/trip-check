import type { FeedStatus, TrainsAnswer } from "@/lib/types";

export { getAlerts, getLineStatuses } from "./feeds/alerts";
export { getArrivals } from "./feeds/arrivals";
export { getDocks } from "./feeds/docks";
export { getTrainTimes } from "./feeds/next-trains";
export { getOnTime } from "./feeds/on-time";
export { getStationAnswer, getStopAnswer } from "./feeds/places";
export { getRoads } from "./feeds/roads";
export { getRouteLive } from "./feeds/route-live";
export { getVehicle } from "./feeds/vehicle";
export { getVehicles } from "./feeds/vehicles";

const down: FeedStatus = { state: "down", updatedAt: null };

export const getTrains = async (): Promise<TrainsAnswer> => ({ feed: down, trains: [] });
