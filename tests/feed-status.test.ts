import { expect, test } from "vitest";
import { ALERTS_FRESH, DOWN, statusAt, VEHICLES_FRESH, worst } from "@/lib/feeds/status";

const now = Date.parse("2026-12-28T21:00:00Z");
const ago = (seconds: number) => now - seconds * 1000;

test("vehicles and arrivals are stale after 90 seconds", () => {
  expect(statusAt(ago(90), VEHICLES_FRESH, now).state).toBe("live");
  expect(statusAt(ago(91), VEHICLES_FRESH, now)).toEqual({
    state: "stale",
    updatedAt: "2026-12-28T20:58:29.000Z",
  });
});

test("alerts are stale after 5 minutes", () => {
  expect(statusAt(ago(300), ALERTS_FRESH, now).state).toBe("live");
  expect(statusAt(ago(301), ALERTS_FRESH, now).state).toBe("stale");
});

test("a feed that doesn't say when it was made is down", () => {
  expect(statusAt(null, VEHICLES_FRESH, now)).toEqual(DOWN);
  expect(statusAt(Number.NaN, VEHICLES_FRESH, now)).toEqual(DOWN);
});

test("two feeds together are as good as the worse one and as old as the older one", () => {
  const fresh = statusAt(ago(10), VEHICLES_FRESH, now);
  const old = statusAt(ago(100), VEHICLES_FRESH, now);
  expect(worst(fresh, old)).toEqual(old);
  expect(worst(old, fresh)).toEqual(old);
  expect(worst(fresh, DOWN)).toEqual({ state: "down", updatedAt: fresh.updatedAt });
});
