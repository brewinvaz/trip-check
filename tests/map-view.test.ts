import { describe, expect, it } from "vitest";
import { boxAround, contains, LIMITS, paddingFor } from "@/lib/map/view";

describe("room around the map", () => {
  it.each([
    [320, 640],
    [430, 880],
    [1024, 640],
    [1280, 720],
    [1920, 1080],
  ])("leaves something to look at in a window of %s by %s", (width, height) => {
    for (const chosen of [true, false]) {
      const { top, right, bottom, left } = paddingFor(width, height, chosen);
      expect(width - left - right).toBeGreaterThan(250);
      expect(height - top - bottom).toBeGreaterThan(180);
    }
  });
});

it("finds the box around some lines, and nothing around none", () => {
  const box = boxAround([
    [
      [-79.4, 43.6],
      [-79.3, 43.7],
    ],
    [[-79.5, 43.65]],
  ]);
  expect(box).toEqual([
    [-79.5, 43.6],
    [-79.3, 43.7],
  ]);
  expect(boxAround([])).toBeNull();
});

it("knows what is on the map", () => {
  expect(contains(LIMITS, [-79.38, 43.65])).toBe(true);
  expect(contains(LIMITS, [-73.57, 45.5])).toBe(false);
});
