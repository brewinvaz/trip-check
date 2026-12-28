import type { FeedStatus, RouteLive, TrainsAnswer, VehicleDetail } from "@/lib/types";

export { getAlerts, getLineStatuses } from "./feeds/alerts";
export { getArrivals } from "./feeds/arrivals";
export { getDocks } from "./feeds/docks";
export { getTrainTimes } from "./feeds/next-trains";
export { getOnTime } from "./feeds/on-time";
export { getStationAnswer, getStopAnswer } from "./feeds/places";
export { getVehicles } from "./feeds/vehicles";

const down: FeedStatus = { state: "down", updatedAt: null };

export const getVehicle = async (_id: string): Promise<VehicleDetail> => ({
  feed: down,
  vehicle: null,
  towards: null,
  next: [],
});
export const getTrains = async (): Promise<TrainsAnswer> => ({ feed: down, trains: [] });
export const getRouteLive = async (_routeId: string): Promise<RouteLive> => ({
  feed: down,
  vehicles: [],
  spacing: [],
});
