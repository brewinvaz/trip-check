import { describe, expect, test } from "vitest";
import { nameTrains, placesOf, postsAlong } from "@/lib/feeds/train-estimate";
import { layRails, spotOnMap } from "@/lib/feeds/train-map";

const now = Date.parse("2026-12-28T21:00:00Z");

test("asks platforms evenly along the line, and always the last one", () => {
  expect(postsAlong([0, 5, 10, 15, 20, 25, 30, 35, 40], 4)).toEqual([2, 4, 6, 8]);
  expect(postsAlong([0, 3, 8], 1)).toEqual([2]);
  expect(postsAlong([0, 3], 4)).toEqual([0, 1]);
});

describe("where trains are", () => {
  test("a train due in 4 minutes is 4 minutes of track away", () => {
    expect(placesOf([{ place: 10, minutes: [4, 9], at: now }], now)).toEqual([6, 1]);
  });

  test("moves on while the answer gets older, until it has arrived", () => {
    expect(placesOf([{ place: 10, minutes: [0.5, 4], at: now - 60_000 }], now)).toEqual([7]);
  });

  test("a train that hasn't left the first station isn't shown", () => {
    expect(placesOf([{ place: 10, minutes: [10, 11], at: now }], now)).toEqual([0]);
  });

  test("each stretch is told by the platform at its end, so nobody is counted twice", () => {
    const near = { place: 10, minutes: [2], at: now };
    const far = { place: 20, minutes: [3, 12], at: now };
    expect(placesOf([far, near], now)).toEqual([8, 17]);
  });
});

describe("names", () => {
  let last = 0;
  const newId = () => `t${++last}`;
  const at = (place: number, directionId: 0 | 1 = 0) => ({ lineId: "1", directionId, place });

  test("a train keeps its name while it moves", () => {
    const first = nameTrains([], [at(5), at(9)], newId);
    const second = nameTrains(first, [at(9.4), at(5.2), at(30)], newId);
    expect(second.map(({ id }) => id)).toEqual(["t2", "t1", "t3"]);
  });

  test("a train the other way, or too far off, is another one", () => {
    const first = nameTrains([], [at(5)], newId);
    const names = nameTrains(first, [at(5, 1), at(6.6)], newId).map(({ id }) => id);
    expect(names).not.toContain(first[0]?.id);
  });
});

test("puts a train on the line's shape, pointing the way it goes", () => {
  const line = {
    shape: [
      [-79.4, 43.6],
      [-79.4, 43.7],
    ] as [number, number][],
    stationIds: ["south", "north"],
    minutes: [0, 10],
  };
  const stations = new Map([
    ["south", { lat: 43.6, lon: -79.4 }],
    ["north", { lat: 43.7, lon: -79.4 }],
  ]);
  const rails = layRails(line, stations);
  expect(spotOnMap(rails, 0, 2.5)).toEqual({ lat: 43.625, lon: -79.4, bearing: 0 });
  expect(spotOnMap(rails, 1, 2.5)).toEqual({ lat: 43.675, lon: -79.4, bearing: 180 });
});
