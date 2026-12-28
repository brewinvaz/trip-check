import { expect, test } from "vitest";
import {
  type Asker,
  later,
  type Request,
  readNextTrains,
  serviceStatus,
  spend,
} from "@/lib/feeds/next-trains";

const now = Date.parse("2026-12-28T21:00:00Z");

function spendMany(count: number, asker: Asker, start: Request[] = []): Request[] {
  let requests = start;
  for (let i = 0; i < count; i++) requests = spend(requests, asker, now) ?? requests;
  return requests;
}

test("asks at most 20 times a minute", () => {
  const full = spendMany(25, "people");
  expect(full).toHaveLength(20);
  expect(spend(full, "people", now + 59_000)).toBeNull();
  expect(spend(full, "people", now + 60_000)).toHaveLength(1);
});

test("the map leaves 8 of them for people", () => {
  const byMap = spendMany(20, "map");
  expect(byMap).toHaveLength(12);
  expect(spendMany(20, "people", byMap)).toHaveLength(20);
});

test("reads the minutes, soonest first and once each", () => {
  expect(readNextTrains([{ nextTrains: "4, 4, 9" }])).toEqual([4, 9]);
  expect(readNextTrains([{ nextTrains: "12, 0, 7" }])).toEqual([0, 7, 12]);
});

test("no trains is an answer, but something else than a list isn't", () => {
  expect(readNextTrains([])).toEqual([]);
  expect(readNextTrains([{ nextTrains: "" }])).toEqual([]);
  expect(() => readNextTrains({ message: "slow down" })).toThrow();
});

test("an answer that is used again counts down", () => {
  expect(later([0, 2, 5], 0)).toEqual([0, 2, 5]);
  expect(later([0, 2, 5], 61_000)).toEqual([1, 4]);
});

test("the service is as fresh as what riders last asked for", () => {
  const status = (answered: number, failed: number) =>
    serviceStatus(answered, failed, 90_000, now).state;
  expect(status(now - 10_000, 0)).toBe("live");
  expect(status(now - 10_000, now - 5_000)).toBe("down");
  expect(status(now - 91_000, 0)).toBe("stale");
  expect(serviceStatus(0, 0, 90_000, now)).toEqual({ state: "stale", updatedAt: null });
});
