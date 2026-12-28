import { describe, expect, it } from "vitest";
import { inOrder, type Way, walkMinutes } from "@/lib/commutes/other-way";

const ready = Date.parse("2026-12-28T13:00:00Z");
const at = (minutes: number) => ready + minutes * 60_000;
const way = (routeId: string, walkBefore = 0, walkAfter = 0): Way => ({
  routeId,
  mode: "bus",
  directionId: 0,
  from: { id: "a", name: "A" },
  to: { id: "b", name: "B" },
  walkBefore,
  walkAfter,
});
const run = (departs: number, arrives: number) => ({ departs: at(departs), arrives: at(arrives) });
const best = (ways: Parameters<typeof inOrder>[0], onFoot = 90) =>
  inOrder(ways, ready, onFoot).map(({ way, departs, arrives }) => [
    way.routeId,
    (departs - ready) / 60_000,
    (arrives - ready) / 60_000,
  ]);

it("walks a quarter further than the straight line, at 80 m a minute", () => {
  expect([0, 64, 65, 500].map(walkMinutes)).toEqual([0, 1, 2, 8]);
});

describe("another way", () => {
  it("puts the one that arrives first at the top, with the walk at the end", () => {
    const quick = { way: way("36", 0, 8), runs: [run(5, 20)] };
    const close = { way: way("96"), runs: [run(9, 25)] };
    expect(best([quick, close])).toEqual([
      ["96", 9, 25],
      ["36", 5, 28],
    ]);
  });

  it("takes the first one that you can walk to with a minute to spare", () => {
    const runs = [run(12, 30), run(4, 22), run(5, 23)];
    expect(best([{ way: way("36", 4), runs }])).toEqual([["36", 5, 23]]);
  });

  it("leaves out a route with nothing in the next 30 minutes", () => {
    expect(best([{ way: way("36"), runs: [run(31, 40)] }])).toEqual([]);
    expect(best([{ way: way("36"), runs: [] }])).toEqual([]);
  });

  it("leaves out one that is slower than walking", () => {
    expect(best([{ way: way("36"), runs: [run(10, 16)] }], 15)).toEqual([]);
  });
});
