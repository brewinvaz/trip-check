import { transit_realtime } from "gtfs-realtime-bindings";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { shared } from "@/lib/server/cache";
import { getTrainTimes } from "@/lib/server/feeds/next-trains";
import { realtime } from "@/lib/server/feeds/source";
import type { Station } from "@/lib/types";

const now = Date.parse("2026-12-28T21:00:00Z");
const { FeedMessage } = transit_realtime;

function feedMade(secondsAgo: number): Response {
  const bytes = FeedMessage.encode({
    header: { gtfsRealtimeVersion: "2.0", timestamp: now / 1000 - secondsAgo },
    entity: [{ id: "1", vehicle: { vehicle: { id: "4507" } } }],
  }).finish();
  return new Response(new Uint8Array(bytes));
}

const get = vi.fn<(url: string) => Promise<Response>>();

beforeEach(() => {
  vi.useFakeTimers({ now });
  vi.stubGlobal("fetch", get.mockReset());
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a realtime feed", () => {
  test("gives what it holds while it is live", async () => {
    get.mockResolvedValue(feedMade(30));
    const { feed, entities } = await realtime("vehicles", 90_000);
    expect(feed.state).toBe("live");
    expect(entities).toHaveLength(1);
  });

  test("gives nothing when it is old, and says how old", async () => {
    get.mockResolvedValue(feedMade(91));
    expect(await realtime("vehicles", 90_000)).toEqual({
      feed: { state: "stale", updatedAt: "2026-12-28T20:58:29.000Z" },
      entities: [],
    });
  });

  test("is down when it can't be reached or read", async () => {
    const down = { feed: { state: "down", updatedAt: null }, entities: [] };
    get.mockRejectedValueOnce(new Error("timeout"));
    expect(await realtime("trips", 90_000)).toEqual(down);
    get.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    expect(await realtime("trips", 90_000)).toEqual(down);
  });
});

test("many visitors at once make one request, and so do later ones for a few seconds", async () => {
  get.mockImplementation(async () => feedMade(5));
  const ask = () => shared("test-feed", 10_000, () => realtime("vehicles", 90_000));
  await Promise.all([ask(), ask(), ask()]);
  vi.advanceTimersByTime(9_000);
  await ask();
  expect(get).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(2_000);
  await ask();
  expect(get).toHaveBeenCalledTimes(2);
});

describe("next trains at a station", () => {
  const platform = { lineId: "1", stepFree: true };
  const station = {
    name: "Finch",
    platforms: [
      { ...platform, code: "100", directionId: 0, towards: "Vaughan Metropolitan Centre" },
      { ...platform, code: "200", directionId: 1, towards: "Finch" },
    ],
  } as Station;

  test("count down between requests, go stale after 90 seconds, and skip where trains only arrive", async () => {
    get.mockImplementation(async () => Response.json([{ nextTrains: "2, 6" }]));
    const [first, ...others] = await getTrainTimes(station);
    expect(others).toEqual([]);
    expect(first).toMatchObject({ feed: { state: "live" }, minutes: [2, 6] });

    get.mockRejectedValue(new Error("timeout"));
    vi.advanceTimersByTime(60_000);
    expect((await getTrainTimes(station))[0]).toMatchObject({
      feed: { state: "live" },
      minutes: [1, 5],
    });
    vi.advanceTimersByTime(31_000);
    expect((await getTrainTimes(station))[0]).toMatchObject({
      feed: { state: "stale", updatedAt: "2026-12-28T21:00:00.000Z" },
      minutes: [],
    });
  });
});
