import { describe, expect, it } from "vitest";
import { nextTrains, routeStatus } from "@/components/saved/next";
import type { Alert, AlertsAnswer, FeedStatus, TrainTimes } from "@/lib/types";

const live: FeedStatus = { state: "live", updatedAt: null };
const down: FeedStatus = { state: "down", updatedAt: null };
const trains = (towards: string, minutes: number[], feed = live): TrainTimes => ({
  platform: { code: towards, lineId: "1", directionId: 0, towards, stepFree: null },
  feed,
  minutes,
});
const alert = (kind: Alert["kind"], routeIds: string[], disruption = true): Alert => ({
  id: kind,
  keys: [],
  kind,
  disruption,
  mode: "bus",
  routeIds,
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "",
  description: "",
  startsAt: null,
  endsAt: null,
});
const news = (active: Alert[], feed = live): AlertsAnswer => ({ feed, active, upcoming: [] });

describe("what is next at a saved place", () => {
  it("gives the soonest train each way, and none from a feed that is down", () => {
    const all = [trains("Finch", [6, 11]), trains("Vaughan", [2]), trains("Kipling", [1], down)];
    expect(nextTrains(all).map(({ towards, minutes }) => `${towards} ${minutes}`)).toEqual([
      "Vaughan 2",
      "Finch 6",
    ]);
  });

  it("says how a route is running", () => {
    expect(routeStatus(news([]), "25").word).toBe("No delays or detours");
    expect(routeStatus(news([alert("detour", ["25"]), alert("delay", ["25"])]), "25").word).toBe(
      "Detour",
    );
    expect(routeStatus(news([alert("delay", ["72"])]), "25").tone).toBe("ok");
    expect(routeStatus(news([alert("other", ["25"], false)]), "25").tone).toBe("ok");
  });

  it("never calls a route fine when the alerts aren't live", () => {
    expect(routeStatus(null, "25").word).toBe("Can't tell");
    expect(routeStatus(news([], down), "25").word).toBe("Can't tell");
  });
});
