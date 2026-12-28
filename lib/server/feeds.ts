import type {
  AlertsAnswer,
  Arrival,
  Dock,
  FeedStatus,
  LineStatus,
  OnTime,
  RouteLive,
  Station,
  TrainsAnswer,
  TrainTimes,
  VehicleDetail,
} from "@/lib/types";

export { getStationAnswer, getStopAnswer } from "./feeds/places";
export { getVehicles } from "./feeds/vehicles";

const down: FeedStatus = { state: "down", updatedAt: null };

export const getVehicle = async (_id: string): Promise<VehicleDetail> => ({
  feed: down,
  vehicle: null,
  towards: null,
  next: [],
});
/** Soonest first. */
export const getArrivals = async (
  _stopId: string,
): Promise<{ feed: FeedStatus; arrivals: Arrival[] }> => ({ feed: down, arrivals: [] });
export const getTrainTimes = async (_station: Station): Promise<TrainTimes[]> => [];
export const getTrains = async (): Promise<TrainsAnswer> => ({ feed: down, trains: [] });
export const getAlerts = async (): Promise<AlertsAnswer> => ({
  feed: down,
  active: [],
  upcoming: [],
});
/** Always all five lines, in order. */
export const getLineStatuses = async (): Promise<LineStatus[]> => [];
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
export const getDocks = async (): Promise<{ feed: FeedStatus; docks: Dock[] }> => ({
  feed: down,
  docks: [],
});
