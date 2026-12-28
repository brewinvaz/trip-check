import { expect, it } from "vitest";
import { speedWords } from "@/components/vehicle/words";

const now = Date.parse("2026-12-28T21:00:00Z");
const words = (speed: number | null, secondsAgo = 10) =>
  speedWords({ speed, reportedAt: new Date(now - secondsAgo * 1000).toISOString() }, now);

it("says how fast a vehicle goes, or that it stopped", () => {
  expect(words(24)).toBe("24 km/h");
  expect(words(3)).toBe("3 km/h");
  expect(words(2)).toBe("Stopped");
  expect(words(0)).toBe("Stopped");
});

it("says nothing when the speed is missing or old", () => {
  expect(words(null)).toBeNull();
  expect(words(24, 90)).toBe("24 km/h");
  expect(words(24, 91)).toBeNull();
});
