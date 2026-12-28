import type {
  Direction,
  Line,
  NearbyAnswer,
  Network,
  Place,
  Ride,
  RideOption,
  Route,
  RouteAnswer,
  RouteHours,
  Scheduled,
  SearchAnswer,
  Station,
  Stop,
} from "@/lib/types";

export const getRoutes = async (): Promise<Route[]> => [];
export const getRoute = async (_id: string): Promise<RouteAnswer | null> => null;
export const getStop = async (_id: string): Promise<Stop | null> => null;
export const getStation = async (_id: string): Promise<Station | null> => null;
export const getStations = async (): Promise<Station[]> => [];
export const getLines = async (): Promise<Line[]> => [];
export const getNetwork = async (): Promise<Network> => ({ lines: [], stations: [], routes: [] });
export const search = async (_text: string): Promise<SearchAnswer> => ({
  routes: [],
  stations: [],
  stops: [],
});
export const nearby = async (
  _lat: number,
  _lon: number,
  _metres?: number,
): Promise<NearbyAnswer> => ({ stations: [], stops: [] });
/** The routes that leave from a place, and where each one goes after it. */
export const rideOptions = async (_place: Place): Promise<RideOption[]> => [];
/** Scheduled minutes on board. */
export const rideMinutes = async (_ride: Ride, _at: Date): Promise<number | null> => null;
/** The usual minutes between trips at a stop or station at that time. */
export const usualGap = async (
  _routeId: string,
  _directionId: Direction,
  _placeId: string,
  _at: Date,
): Promise<number | null> => null;
/** The next departures from the timetable, soonest first. Buses and streetcars only. */
export const nextScheduled = async (
  _stopId: string,
  _routeId: string,
  _directionId: Direction,
  _after: Date,
  _count: number,
): Promise<string[]> => [];
/** Every route at a stop that isn't in `except`, with its next scheduled times. */
export const scheduledAt = async (
  _stopId: string,
  _except: string[],
  _after: Date,
): Promise<Scheduled[]> => [];
export const routeHours = async (_routeId: string, _at: Date): Promise<RouteHours[]> => [];
/** When a live trip is due at a stop by the timetable. */
export const dueAt = async (_tripId: string, _stopId: string, _near: Date): Promise<Date | null> =>
  null;
