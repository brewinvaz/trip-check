import { describe, expect, it } from "vitest";
import { outagesOf, stepFreeAt } from "@/components/access/access";
import type { Alert, AlertsAnswer, FeedStatus, Platform } from "@/lib/types";

const alert = (id: string, title: string, stationId: string) =>
  ({ id, title, kind: "access", stationIds: [stationId] }) as Alert;
const christie = alert(
  "1",
  "Christie: elevator out of service between concourse and the platform while we perform maintenance",
  "christie",
);
const bay = alert("2", "Bay: escalator out of service from concourse to platform", "bay");
const answer = (active: Alert[], state: FeedStatus["state"] = "live"): AlertsAnswer => ({
  feed: { state, updatedAt: null },
  active,
  upcoming: [],
});
const station = (id: string, ...stepFree: (boolean | null)[]) => ({
  id,
  platforms: stepFree.map((free) => ({ stepFree: free }) as Platform),
});

describe("a step-free station", () => {
  it("has a way in to every platform, live alerts and no elevator out", () => {
    expect(stepFreeAt(station("bay", true, true), answer([christie]))).toBe("yes");
  });

  it("isn't one while its elevator is out, but an escalator doesn't matter", () => {
    expect(stepFreeAt(station("christie", true, true), answer([christie]))).toBe("elevator_out");
    expect(stepFreeAt(station("bay", true, true), answer([bay]))).toBe("yes");
  });

  it("isn't one when any platform has only stairs", () => {
    expect(stepFreeAt(station("king", true, false), answer([]))).toBe("no");
  });

  it("is unknown when the alerts aren't live or a platform isn't known", () => {
    expect(stepFreeAt(station("bay", true), answer([], "stale"))).toBe("unknown");
    expect(stepFreeAt(station("bay", true), null)).toBe("unknown");
    expect(stepFreeAt(station("bay", true, null), answer([]))).toBe("unknown");
    expect(stepFreeAt(station("bay"), answer([]))).toBe("unknown");
  });
});

it("lists elevators before escalators, with the station's own name", () => {
  const outages = outagesOf([bay, christie], { christie: "Christie", bay: "Bay" });
  expect(outages.map(({ station: name, elevator }) => [name, elevator])).toEqual([
    ["Christie", true],
    ["Bay", false],
  ]);
  expect(outages[0]?.detail).toBe(
    "Between concourse and the platform while we perform maintenance",
  );
});
