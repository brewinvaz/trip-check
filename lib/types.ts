/** Shapes shared by the API and the screens. Times are ISO strings in UTC; people always see Toronto time. */

export type Mode = "bus" | "streetcar" | "subway";
export type Direction = 0 | 1;
/** Longitude first, as the map wants it. */
export type LonLat = [number, number];

/** Every live answer carries one. Unless it is "live", the data beside it is empty. */
export interface FeedStatus {
  state: "live" | "stale" | "down";
  /** When the source made its data. */
  updatedAt: string | null;
}

export interface Route {
  id: string;
  name: string;
  mode: Mode;
  /** Subway lines have their own colours. Buses are red and streetcars blue in the UI. */
  color: string;
  textColor: string;
  tags: ("express" | "night")[];
}

/** `id` is the number on the pole. */
export interface Stop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  routeIds: string[];
  stationId: string | null;
}

export interface RoutePath {
  directionId: Direction;
  /** "Eastbound" */
  name: string;
  /** "Broadview Station" */
  towards: string;
  stopIds: string[];
  /** Scheduled minutes from the first stop, one for each stop. */
  minutes: number[];
  shape: LonLat[];
  /** The shapes of the other branches. */
  branches: LonLat[][];
}

export interface Platform {
  /** The code that the next-train service takes. */
  code: string;
  lineId: string;
  directionId: Direction;
  /** "Finch" */
  towards: string;
  stepFree: boolean | null;
}

export interface Station {
  /** A slug, such as "bloor-yonge". */
  id: string;
  name: string;
  lat: number;
  lon: number;
  lineIds: string[];
  platforms: Platform[];
  stopIds: string[];
}

/** Direction 0 follows `stationIds` from start to end, and 1 goes back. */
export interface Line {
  id: string;
  name: string;
  color: string;
  textColor: string;
  stationIds: string[];
  /** Scheduled minutes from the first station. */
  minutes: number[];
  /** What each direction is called: [towards the end, towards the start]. */
  towards: [string, string];
  shape: LonLat[];
}

/** Everything the map draws that doesn't move. */
export interface Network {
  lines: Line[];
  stations: Pick<Station, "id" | "name" | "lat" | "lon" | "lineIds">[];
  routes: { id: string; mode: "bus" | "streetcar"; shapes: LonLat[][] }[];
}

export type Crowding = "seats" | "few" | "full";

export interface Vehicle {
  id: string;
  routeId: string;
  mode: "bus" | "streetcar";
  lat: number;
  lon: number;
  bearing: number | null;
  tripId: string | null;
  directionId: Direction | null;
  crowding: Crowding | null;
  /** Seconds behind the timetable. Negative is early. */
  lateness: number | null;
  /** In km/h, when it last reported. */
  speed: number | null;
  reportedAt: string;
}

export interface VehiclesAnswer {
  feed: FeedStatus;
  vehicles: Vehicle[];
}

/** How many are out. Zero unless the feed is live. */
export interface VehicleCounts {
  feed: FeedStatus;
  buses: number;
  streetcars: number;
}

/** How many disruptions are on now. Zero unless the feed is live. */
export interface AlertCount {
  feed: FeedStatus;
  disruptions: number;
}

/** Worked out from next-train times, and always labelled as an estimate. */
export interface Train {
  id: string;
  lineId: string;
  directionId: Direction;
  lat: number;
  lon: number;
  bearing: number | null;
  /** The name of the station it reaches next. */
  nextStation: string | null;
}

export interface TrainsAnswer {
  feed: FeedStatus;
  trains: Train[];
}

export interface TrainDetail {
  feed: FeedStatus;
  /** Null when it isn't on the line any more. */
  train: Train | null;
  towards: string | null;
  next: { stationId: string; name: string; at: string }[];
}

export interface VehicleDetail {
  feed: FeedStatus;
  vehicle: Vehicle | null;
  towards: string | null;
  next: { stopId: string; name: string; at: string }[];
}

export interface Arrival {
  routeId: string;
  mode: "bus" | "streetcar";
  /** "Broadview Station" */
  towards: string;
  directionId: Direction | null;
  tripId: string;
  vehicleId: string | null;
  at: string;
  crowding: Crowding | null;
  lateness: number | null;
}

/** From the timetable, never live, and always labelled "Scheduled". */
export interface Scheduled {
  routeId: string;
  towards: string;
  times: string[];
}

export interface StopAnswer {
  stop: Stop;
  routes: Route[];
  feed: FeedStatus;
  arrivals: Arrival[];
  /** Due here in the next hour, but not coming. Kept apart, so that none is taken for an arrival. */
  cancelled?: Arrival[];
  /** Only for routes with nothing live coming. */
  scheduled: Scheduled[];
}

export interface TrainTimes {
  platform: Platform;
  feed: FeedStatus;
  /** Minutes from now, soonest first. */
  minutes: number[];
}

export interface StationAnswer {
  station: Station;
  lines: Line[];
  routes: Route[];
  stops: Stop[];
  trains: TrainTimes[];
}

export interface RouteAnswer {
  route: Route;
  paths: RoutePath[];
  stops: Record<string, Stop>;
}

/** Two or more vehicles within 2 minutes of each other. */
export interface Bunch {
  vehicleIds: string[];
  /** The stop they are near. */
  stopId: string;
}

/** A wait over twice the usual one, and at least 15 minutes. */
export interface Gap {
  afterVehicleId: string;
  stopId: string;
  minutes: number;
  /** The usual minutes between trips there at this time. Null when they come too unevenly to say. */
  usual: number | null;
}

export interface Spacing {
  directionId: Direction;
  /** In order along the route. `at` runs from 0 at the first stop to 1 at the last. */
  vehicles: { id: string; at: number; stopId: string }[];
  /** Null when predictions aren't live. */
  bunches: Bunch[] | null;
  gaps: Gap[] | null;
}

export interface RouteLive {
  feed: FeedStatus;
  vehicles: Vehicle[];
  spacing: Spacing[];
}

export interface RouteHours {
  directionId: Direction;
  first: string | null;
  last: string | null;
  /** The usual minutes between trips at this time of day. */
  every: [number, number] | null;
}

export type AlertKind =
  "closure" | "bypass" | "detour" | "delay" | "slow_zone" | "access" | "other";

export interface Alert {
  id: string;
  /** Every name it has had in either feed, so nobody is told twice. */
  keys: string[];
  kind: AlertKind;
  /** Slow zones, access, "other" and what may be over are notes, and never disrupt a trip. */
  disruption: boolean;
  mode: Mode | null;
  routeIds: string[];
  stopIds: string[];
  /** Every station it covers, ends included. */
  stationIds: string[];
  /** "Eastbound", or null for both ways. */
  direction: string | null;
  title: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
}

export interface AlertsAnswer {
  feed: FeedStatus;
  active: Alert[];
  upcoming: Alert[];
}

export interface LineStatus {
  lineId: string;
  /** "unknown" when the feed isn't live and nothing bad is known. Never shown as normal. */
  state: "normal" | "slow_zones" | "disrupted" | "unknown";
  reason: string | null;
}

export interface OnTime {
  feed: FeedStatus;
  measured: number;
  early: number;
  onTime: number;
  late: number;
  veryLate: number;
}

export interface SearchAnswer {
  routes: Route[];
  stations: Pick<Station, "id" | "name" | "lineIds">[];
  stops: Stop[];
}

export interface NearbyAnswer {
  stations: { station: Pick<Station, "id" | "name" | "lineIds">; metres: number }[];
  stops: { stop: Stop; metres: number }[];
}

export interface Dock {
  id: string;
  name: string;
  lat: number;
  lon: number;
  bikes: number;
  docks: number;
  metres?: number;
}

export interface RoadClosure {
  id: string;
  road: string;
  place: string | null;
  reason: string | null;
  endsAt: string | null;
  shape: LonLat[];
}

export type Place = { kind: "stop" | "station"; id: string };

export interface Ride {
  kind: "ride";
  routeId: string;
  mode: Mode;
  directionId: Direction;
  /** Stop ids, or station ids on the subway. */
  fromId: string;
  toId: string;
}

export interface Walk {
  kind: "walk";
  /** 1 to 60. */
  minutes: number;
  /** What is at the far end, up to 40 characters. */
  place: string | null;
}

export type Step = Ride | Walk;

export interface CommuteInput {
  name: string;
  /** 1 is Monday, 7 is Sunday. */
  days: number[];
  /** "08:00" in Toronto. An end before the start is on the next day. */
  start: string;
  end: string;
  /** 1 to 4 rides, and never two walks in a row. */
  steps: Step[];
  /** Send a notification when it is nearly time to leave. */
  remind: boolean;
}

export interface Commute extends CommuteInput {
  id: string;
}

/** A route that leaves from a place, with the stops it reaches after it. */
export interface RideOption {
  routeId: string;
  mode: Mode;
  directionId: Direction;
  towards: string;
  fromId: string;
  fromName: string;
  /** Latitude and longitude, to tell whether two rides join. */
  fromAt?: [number, number];
  /** `place` is where the next ride would start: the station, when the stop is at one. */
  to: { id: string; name: string; place: Place; at?: [number, number] }[];
}

export type VerdictLevel = "disrupted" | "unknown" | "not_running" | "slower" | "ok";

export interface RideReport {
  step: Ride;
  fromName: string;
  toName: string;
  towards: string;
  /** Minutes on board, from the timetable. */
  minutes: number | null;
  /** Minutes until the next departures: from now for the first ride, from when you'd be there for later ones. */
  next: number[];
  /** Later rides only: the usual minutes between trips, when live times don't reach that far. */
  every?: number | null;
  trouble: "disrupted" | "slower" | null;
}

/** One bus or streetcar that goes around a ride that is hit. Its times are shown as "about". */
export interface OtherWay {
  routeId: string;
  mode: "bus" | "streetcar";
  from: { id: string; name: string };
  to: { id: string; name: string };
  /** Minutes on foot from where the ride would have started, and to where it would have ended. */
  walkBefore: number;
  walkAfter: number;
  departs: string;
  /** Where the ride would have ended, with the walk. */
  arrives: string;
}

export interface Verdict {
  level: VerdictLevel;
  headline: string;
  /** Most important first, each starting with its route: "504: Detour via Queen St". */
  reasons: string[];
  notes: string[];
  rides: RideReport[];
  /** Always shown as "about". */
  arrival: { leaveAt: string; arriveAt: string; text: string } | null;
  /** The latest time to leave, for a trip that is today. `at` is now when it is already too `late`. */
  leaveBy: { at: string; about: boolean; late: boolean; text: string } | null;
  /** Only when nothing is running. */
  nextScheduled: { routeId: string; at: string } | null;
  /** Only when the trip is disrupted or nothing is running, and there is one. */
  otherWay: OtherWay | null;
  /** The one that is on now, or on soonest, comes first. */
  startsAt: string;
  active: boolean;
  checkedAt: string;
}

export interface CommuteAnswer {
  commute: Commute;
  verdict: Verdict;
}

/** The disruptions that hit a ride of one commute. */
export interface CommuteAlerts {
  feed: FeedStatus;
  alerts: Alert[];
}

export interface User {
  id: string;
  email: string;
}

/** `error` can be shown to people as it is. */
export interface ApiError {
  error: string;
  code: string;
  retryAfter?: number;
}
