import { transit_realtime } from "gtfs-realtime-bindings";
import { expect, test } from "vitest";
import { decode, type Entity } from "@/lib/feeds/gtfs";
import { crowdingOf, readVehicles } from "@/lib/feeds/vehicles";

const now = Date.parse("2026-12-28T21:00:00Z");
const direction = { routeId: "504", directionId: 1 as const, towards: "", lastStopId: "" };
const data = {
  trip: (id: string) => (id === "t1" ? direction : null),
  lateness: new Map([["t1", 90]]),
  routes: new Map([
    ["504", { mode: "streetcar" as const }],
    ["1", { mode: "subway" as const }],
  ]),
};

function vehicle(change: Partial<NonNullable<Entity["vehicle"]>> = {}): Entity {
  return {
    id: "1",
    vehicle: {
      trip: { tripId: "t1", routeId: "504" },
      vehicle: { id: "4507" },
      position: { latitude: 43.659511, longitude: -79.324943, bearing: 257, speed: 7.2 },
      timestamp: now / 1000 - 20,
      occupancyStatus: 2,
      ...change,
    },
  };
}

test("reads where a vehicle on a trip is", () => {
  expect(readVehicles([vehicle()], data, now)).toEqual([
    {
      id: "4507",
      routeId: "504",
      mode: "streetcar",
      lat: 43.65951,
      lon: -79.32494,
      bearing: 257,
      tripId: "t1",
      directionId: 1,
      crowding: "few",
      lateness: 90,
      speed: 26,
      reportedAt: "2026-12-28T20:59:40.000Z",
    },
  ]);
});

test("leaves out vehicles that aren't in service, are lost or have gone quiet", () => {
  const entities = [
    vehicle({ trip: undefined }),
    vehicle({ trip: { tripId: "t1", routeId: "999" } }),
    vehicle({ trip: { tripId: "t1", routeId: "1" } }),
    vehicle({ position: { latitude: 0, longitude: 0 } }),
    vehicle({ timestamp: now / 1000 - 301 }),
    vehicle({ timestamp: undefined }),
  ];
  expect(readVehicles(entities, data, now)).toEqual([]);
});

test("a decoded feed keeps when it was made and what it doesn't say", () => {
  const { FeedMessage } = transit_realtime;
  const bytes = FeedMessage.encode(
    FeedMessage.create({
      header: { gtfsRealtimeVersion: "2.0", timestamp: now / 1000 },
      entity: [
        { id: "1", vehicle: { vehicle: { id: "8001" } } },
        { id: "2", isDeleted: true },
      ],
    }),
  ).finish();
  const { madeAt, entities } = decode(bytes);
  expect(madeAt).toBe(now);
  expect(entities).toHaveLength(1);
  expect(entities[0]?.vehicle?.occupancyStatus).toBeUndefined();
});

test("says how full it is only when the feed does", () => {
  expect([0, 1, 2, 3, 4, 5, 6].map(crowdingOf)).toEqual([
    "seats",
    "seats",
    "few",
    "few",
    "full",
    "full",
    "full",
  ]);
  expect(crowdingOf(undefined)).toBeNull();
  expect(crowdingOf(7)).toBeNull();
});

test("a trip that isn't in the timetable has no direction and no lateness", () => {
  const [extra] = readVehicles([vehicle({ trip: { tripId: "x", routeId: "504" } })], data, now);
  expect(extra).toMatchObject({ directionId: null, lateness: null });
});

test("tells standing still apart from an impossible speed or none", () => {
  const at = { latitude: 43.65, longitude: -79.32 };
  const speeds = [{ ...at, speed: 0 }, at, { ...at, speed: 38 }].map((position) =>
    vehicle({ position }),
  );
  expect(readVehicles(speeds, data, now).map(({ speed }) => speed)).toEqual([0, null, null]);
});
