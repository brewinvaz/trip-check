import { describe, expect, it } from "vitest";
import { decide, type RideState } from "@/lib/commutes/verdict";
import type { Alert } from "@/lib/types";
import {
  alert,
  closure,
  detour,
  down,
  live,
  now,
  running,
  slowZone,
  stale,
  streetcar,
  train,
} from "./fixtures";

const toUnion = running(train("1", "eglinton", "union"));
const toSpadina = running(streetcar());
const judge = (rides: RideState[], alerts: Alert[] = [], feed = live) =>
  decide(rides, alerts, feed, now);

describe("the examples in the spec", () => {
  it.each([
    ["no service on my part of the line", [toUnion], [closure], live, "disrupted"],
    [
      "the same closure, starting at 11 tonight",
      [toUnion],
      [{ ...closure, startsAt: "2026-12-29T04:00:00Z" }],
      live,
      "ok",
    ],
    ["a slow zone on my trip", [toUnion], [slowZone], live, "ok"],
    ["a detour that misses a stop part way along", [toSpadina], [detour(["w2"])], live, "slower"],
    ["a detour that misses my stop", [toSpadina], [detour(["w1"])], live, "disrupted"],
    ["alerts that are 10 minutes old", [toUnion], [], stale, "unknown"],
  ] as const)("%s", (_name, rides, alerts, feed, level) => {
    expect(judge([...rides], [...alerts], feed).level).toBe(level);
  });

  it("the slow zone is a note", () => {
    expect(judge([toUnion], [slowZone])).toMatchObject({
      level: "ok",
      reasons: [],
      notes: ["Line 1: Slow zone from King to Union"],
      trouble: [null],
    });
  });
});

describe("the first rule that fits decides", () => {
  const nothing = running(streetcar(), []);
  const delay = alert({ kind: "delay", title: "Delays of up to 10 minutes" });

  it("disrupted beats a feed that is down", () => {
    expect(judge([running(train("1", "eglinton", "union"), [], down)], [closure]).level).toBe(
      "disrupted",
    );
  });

  it("can't tell beats nothing running and slower", () => {
    expect(judge([nothing, running(train("2", "pape", "kipling"), [], down)]).level).toBe(
      "unknown",
    );
    expect(judge([toUnion], [delay], down)).toMatchObject({
      level: "unknown",
      reasons: [
        "The alerts aren't up to date, so there may be a disruption we can't see.",
        "Line 1: Delays of up to 10 minutes",
      ],
    });
  });

  it("nothing running beats slower", () => {
    expect(judge([toUnion, nothing], [delay])).toMatchObject({
      level: "not_running",
      reasons: [
        "504: Nothing is coming to King St at Parliament St right now.",
        "Line 1: Delays of up to 10 minutes",
      ],
    });
  });

  it("says each headline in the agreed words", () => {
    expect(judge([toUnion]).headline).toBe("Yes, your trip looks okay");
    expect(judge([toUnion], [delay]).headline).toBe("Your trip may be slower than usual");
    expect(judge([toUnion], [closure]).headline).toBe("No, your trip is disrupted");
    expect(judge([nothing]).headline).toBe("Nothing is running right now");
    expect(judge([toUnion], [], stale).headline).toBe("We can't tell right now");
  });
});

describe("a long wait", () => {
  it("is over 20 minutes, and only for the first ride", () => {
    expect(judge([running(streetcar(), [20])]).level).toBe("ok");
    expect(judge([running(streetcar(), [21])])).toMatchObject({
      level: "slower",
      reasons: ["504: The next one from King St at Parliament St is 21 min away."],
      trouble: ["slower"],
    });
    expect(judge([toUnion, running(streetcar(), [30])]).level).toBe("ok");
  });
});

describe("which ride has the problem", () => {
  const rides = [toSpadina, running(train("2", "broadview", "bloor-yonge")), toUnion];

  it("is marked on that ride alone, with the worst that hits it", () => {
    expect(judge(rides, [closure]).trouble).toEqual([null, null, "disrupted"]);
    expect(judge(rides, [detour([]), detour(["w4"]), closure])).toMatchObject({
      level: "disrupted",
      trouble: ["disrupted", null, "disrupted"],
    });
  });

  it("puts what stops the trip first, and names every ride that one alert hits", () => {
    const both = alert({ routeIds: ["1", "2"], title: "No trains at Bloor-Yonge" });
    expect(judge(rides, [detour(["w2"]), both]).reasons).toEqual([
      "Line 2 and Line 1: No trains at Bloor-Yonge",
      "504: Detour via Queen St",
    ]);
  });

  it("keeps an elevator's own words, which start with its station", () => {
    const title = "Union Station: elevator 1 out of service";
    const elevator = alert({
      kind: "access",
      disruption: false,
      stationIds: ["union"],
      title,
    });
    expect(judge(rides, [elevator])).toMatchObject({ level: "ok", notes: [title] });
  });
});
