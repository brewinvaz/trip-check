import { transit_realtime } from "gtfs-realtime-bindings";
import { expect, test } from "vitest";
import { decode, type Entity } from "@/lib/feeds/gtfs";
import { readVehicles } from "@/lib/feeds/vehicles";

const now = Date.parse("2026-12-28T21:00:00Z");
const routes = new Map([
  ["504", { mode: "streetcar" as const }],
  ["29", { mode: "bus" as const }],
  ["1", { mode: "subway" as const }],
]);

function vehicle(change: Partial<NonNullable<Entity["vehicle"]>> = {}): Entity {
  return {
    id: "1",
    vehicle: {
      trip: { tripId: "t1", routeId: "504" },
      vehicle: { id: "4507" },
      position: { latitude: 43.659511, longitude: -79.324943, bearing: 257 },
      timestamp: now / 1000 - 20,
      ...change,
    },
  };
}

test("reads where a vehicle on a trip is", () => {
  expect(readVehicles([vehicle()], routes, now)).toEqual([
    {
      id: "4507",
      routeId: "504",
      mode: "streetcar",
      lat: 43.65951,
      lon: -79.32494,
      bearing: 257,
      tripId: "t1",
      directionId: null,
      crowding: null,
      lateness: null,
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
  expect(readVehicles(entities, routes, now)).toEqual([]);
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
