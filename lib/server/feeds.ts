import type { FeedStatus, OnTime, RouteLive, TrainsAnswer, VehicleDetail } from "@/lib/types";

export { getAlerts, getLineStatuses } from "./feeds/alerts";
export { getDocks } from "./feeds/docks";
export { getTrainTimes } from "./feeds/next-trains";
export { getStationAnswer, getStopAnswer } from "./feeds/places";
export { getArrivals } from "./feeds/predictions";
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
export const getOnTime = async (): Promise<OnTime> => ({
  feed: down,
  measured: 0,
  early: 0,
  onTime: 0,
  late: 0,
  veryLate: 0,
});
