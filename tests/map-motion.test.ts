import { describe, expect, it } from "vitest";
import { Fleet, turn } from "@/lib/map/fleet";
import { spread } from "@/lib/map/spread";
import { cutTrack, findOnTrack, makeTrack, metresBetween, pointOnTrack } from "@/lib/map/track";
import type { LonLat } from "@/lib/types";

const corner: LonLat[] = [
  [-79.4, 43.65],
  [-79.4, 43.66],
  [-79.39, 43.66],
];

describe("a track", () => {
  const track = makeTrack(corner);

  it("finds how far along a place is, and the way back to it", () => {
    const { at, away } = findOnTrack(track, [-79.395, 43.6601]);
    expect(away).toBeCloseTo(11, 0);
    const point = pointOnTrack(track, at);
    expect(point[0]).toBeCloseTo(-79.395, 5);
    expect(point[1]).toBeCloseTo(43.66, 5);
  });

  it("cuts out the part between two distances, corners included", () => {
    const part = cutTrack(track, 1_500, 500);
    expect(part).toHaveLength(3);
    expect(part[1]).toEqual(corner[1]);
  });
});

describe("a fleet", () => {
  const bus = (lon: number, lat = 43.65, bearing: number | null = 90) => ({
    id: "a",
    lon,
    lat,
    bearing,
  });

  it("glides from where a vehicle is drawn to where it was last seen", () => {
    const fleet = new Fleet();
    fleet.update([bus(-79.4)], 0, 1_000);
    expect(fleet.isMoving(1)).toBe(false);
    fleet.update([bus(-79.39)], 1_000, 1_000);
    expect(fleet.find("a", 1_500)?.at[0]).toBeCloseTo(-79.395, 6);
    expect(fleet.isMoving(1_500)).toBe(true);
    expect(fleet.find("a", 2_000)?.at[0]).toBe(-79.39);
    expect(fleet.isMoving(2_000)).toBe(false);
  });

  it("jumps when a vehicle turns up far away, and forgets one that has gone", () => {
    const fleet = new Fleet();
    fleet.update([bus(-79.4)], 0, 1_000);
    fleet.update([bus(-79.3)], 0, 1_000);
    expect(fleet.find("a", 0)?.at[0]).toBe(-79.3);
    fleet.update([], 0, 1_000);
    expect(fleet.places(0)).toEqual([]);
  });

  it("keeps a train on its line round a corner", () => {
    const track = makeTrack(corner);
    const fleet = new Fleet(() => track);
    fleet.update([bus(-79.4, 43.655)], 0, 1_000);
    fleet.update([bus(-79.395, 43.66)], 0, 1_000);
    for (const now of [200, 500, 800]) {
      const at = fleet.find("a", now)?.at as LonLat;
      expect(findOnTrack(track, at).away).toBeLessThan(1);
    }
  });

  it("turns the short way round", () => {
    expect(turn(350, 10, 0.5)).toBe(0);
    expect(turn(10, 350, 0.5)).toBe(0);
  });
});

describe("spreading", () => {
  it("moves dots on the same spot apart, but never far", () => {
    const moved = spread(
      [
        { x: 5, y: 5 },
        { x: 5, y: 5 },
        { x: 6, y: 5 },
      ],
      16,
      12,
    );
    for (const [n, a] of moved.entries()) {
      expect(Math.hypot(a.x - 5, a.y - 5)).toBeLessThanOrEqual(13.01);
      for (const b of moved.slice(n + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(9);
      }
    }
  });

  it("leaves a chosen one, and any that are clear, where they are", () => {
    const moved = spread(
      [
        { x: 0, y: 0, fixed: true },
        { x: 2, y: 0 },
        { x: 90, y: 90 },
      ],
      16,
      20,
    );
    expect(moved[0]).toMatchObject({ x: 0, y: 0 });
    expect(moved[1]?.x).toBeCloseTo(16);
    expect(moved[2]).toMatchObject({ x: 90, y: 90 });
  });
});

it("measures metres", () => {
  expect(metresBetween([-79.4, 43.65], [-79.4, 43.66])).toBeCloseTo(1_113, 0);
});
