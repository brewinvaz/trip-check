import { describe, expect, it } from "vitest";
import { closedParts } from "@/lib/map/closed";
import type { Alert, Network } from "@/lib/types";

const ids = ["a", "b", "c", "d", "e"];
const network: Network = {
  lines: [
    {
      id: "1",
      name: "Yonge-University",
      color: "",
      textColor: "",
      stationIds: ids,
      minutes: [],
      towards: ["E", "A"],
      shape: [
        [-79.4, 43.6],
        [-79.4, 43.7],
      ],
    },
  ],
  stations: ids.map((id, n) => ({
    id,
    name: id,
    lineIds: ["1"],
    lon: -79.4,
    lat: 43.61 + n * 0.02,
  })),
  routes: [],
};
const alert = (stationIds: string[], change: Partial<Alert> = {}): Alert => ({
  id: stationIds.join(),
  keys: [],
  kind: "closure",
  disruption: true,
  mode: "subway",
  routeIds: ["1"],
  stopIds: [],
  stationIds,
  direction: null,
  title: "",
  description: "",
  startsAt: null,
  endsAt: null,
  ...change,
});
const ends = (alerts: Alert[]) =>
  closedParts(network, alerts).map(({ shape }) =>
    [shape[0], shape.at(-1)].map((point) => Number(point?.[1].toFixed(3))),
  );

describe("closed parts of a line", () => {
  it("run from the first station of a closure to its last", () => {
    expect(ends([alert(["b", "c", "d"])])).toEqual([[43.63, 43.67]]);
  });

  it("stay apart when two closures don't touch, and join when they do", () => {
    expect(ends([alert(["a", "b"]), alert(["d", "e"])])).toEqual([
      [43.61, 43.63],
      [43.67, 43.69],
    ]);
    expect(ends([alert(["a", "b"]), alert(["b", "c"])])).toEqual([[43.61, 43.65]]);
    expect(ends([alert(["b"]), alert(["c"])])).toEqual([]);
  });

  it("leave out slow zones, stations that trains pass, and other lines", () => {
    expect(ends([alert(["a", "b"], { kind: "slow_zone" })])).toEqual([]);
    expect(ends([alert(["a", "b"], { kind: "bypass" })])).toEqual([]);
    expect(ends([alert(["a", "b"], { routeIds: ["2"] })])).toEqual([]);
  });
});
