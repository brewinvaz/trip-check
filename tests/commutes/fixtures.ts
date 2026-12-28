import { planSubway, planSurface, type RidePlan } from "@/lib/commutes/plan";
import type { RideState } from "@/lib/commutes/verdict";
import type { Alert, FeedStatus, Line, Ride, RouteAnswer, Station, Stop } from "@/lib/types";

/** 8 am on Monday, December 28 in Toronto. */
export const now = new Date("2026-12-28T13:00:00Z");
export const live: FeedStatus = { state: "live", updatedAt: now.toISOString() };
export const stale: FeedStatus = { state: "stale", updatedAt: "2026-12-28T12:50:00Z" };
export const down: FeedStatus = { state: "down", updatedAt: null };

const line = (id: string, stationIds: string[], towards: [string, string]): Line => ({
  id,
  name: `Line ${id}`,
  color: "#000",
  textColor: "#fff",
  stationIds,
  minutes: stationIds.map((_, i) => i * 2),
  towards,
  shape: [],
});

export const line1 = line(
  "1",
  ["finch", "eglinton", "st-clair", "bloor-yonge", "king", "union", "st-andrew", "osgoode"],
  ["Vaughan", "Finch"],
);
export const line2 = line(
  "2",
  ["kipling", "bloor-yonge", "broadview", "pape"],
  ["Kennedy", "Kipling"],
);

const NAMES: Record<string, string> = { "bloor-yonge": "Bloor-Yonge", "st-clair": "St Clair" };
export const stations = [...new Set([...line1.stationIds, ...line2.stationIds])].map((id) => ({
  id,
  name: NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1),
  // Only Line 2 runs east and west, in the order that it is listed.
  lon: -79.5 + 0.05 * Math.max(0, line2.stationIds.indexOf(id)),
})) satisfies Pick<Station, "id" | "name" | "lon">[];

const stop = (id: string, name: string, lat: number, lon = -79.35): Stop => ({
  id,
  name,
  lat,
  lon,
  routeIds: ["504"],
  stationId: null,
});

/** Down one side of the street and back up the other, about 20 metres apart. */
export const king: RouteAnswer = {
  route: { id: "504", name: "King", mode: "streetcar", color: "", textColor: "", tags: [] },
  paths: [
    {
      directionId: 0,
      name: "Westbound",
      towards: "Dundas West Station",
      stopIds: ["w1", "w2", "w3", "w4"],
      minutes: [0, 4, 8, 12],
      shape: [],
      branches: [],
    },
    {
      directionId: 1,
      name: "Eastbound",
      towards: "Broadview Station",
      stopIds: ["e4", "e3", "e2", "e1"],
      minutes: [0, 4, 8, 12],
      shape: [],
      branches: [],
    },
  ],
  stops: Object.fromEntries(
    [
      stop("w1", "King St at Parliament St", 43.72),
      stop("w2", "King St at Church St", 43.71),
      stop("w3", "King St at Bay St", 43.7),
      stop("w4", "King St at Spadina Ave", 43.69),
      stop("e1", "King St at Parliament St", 43.7201, -79.3502),
      stop("e2", "King St at Church St", 43.7101, -79.3502),
      stop("e3", "King St at Bay St", 43.7001, -79.3502),
      stop("e4", "King St at Spadina Ave", 43.6901, -79.3502),
    ].map((one) => [one.id, one]),
  ),
};

export const train = (routeId: string, fromId: string, toId: string): Ride => ({
  kind: "ride",
  routeId,
  mode: "subway",
  directionId: 0,
  fromId,
  toId,
});
export const streetcar = (fromId = "w1", toId = "w4"): Ride => ({
  kind: "ride",
  routeId: "504",
  mode: "streetcar",
  directionId: 0,
  fromId,
  toId,
});

export function planned(ride: Ride): RidePlan {
  const lines = [line1, line2];
  const plan =
    ride.mode === "subway"
      ? planSubway(
          ride,
          lines.find(({ id }) => id === ride.routeId),
          stations,
        )
      : planSurface(ride, king);
  if (!plan) throw new Error("that ride can't be made");
  return plan;
}

export const running = (ride: Ride, coming = [3, 8], feed = live): RideState => ({
  plan: planned(ride),
  coming,
  feed,
});

export const alert = (change: Partial<Alert>): Alert => ({
  id: "a1",
  keys: ["a1"],
  kind: "closure",
  disruption: true,
  mode: "subway",
  routeIds: ["1"],
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "No service",
  description: "",
  startsAt: null,
  endsAt: null,
  ...change,
});

export const closure = alert({
  stationIds: ["st-clair", "bloor-yonge"],
  title: "No service from St Clair to Bloor-Yonge",
});
export const slowZone = alert({
  kind: "slow_zone",
  disruption: false,
  stationIds: ["king", "union"],
  title: "Slow zone from King to Union",
});
export const detour = (stopIds: string[], direction: string | null = null) =>
  alert({
    kind: "detour",
    mode: "streetcar",
    routeIds: ["504"],
    stopIds,
    direction,
    title: "Detour via Queen St",
  });
