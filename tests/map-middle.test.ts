import { describe, expect, it, test } from "vitest";
import { hasMoved, middleAddress, middleIn } from "@/lib/map/middle";

describe("the middle of the map in an address", () => {
  it("is rounded to about 100 metres, and reads back the same", () => {
    expect(middleAddress([-79.391_987_6, 43.660_512_3])).toBe("/nearby?lat=43.661&lon=-79.392");
    expect(middleIn({ lat: "43.661", lon: "-79.392" })).toEqual([-79.392, 43.661]);
  });

  test.each([
    [{}],
    [{ lat: "43.66" }],
    [{ lat: "", lon: "" }],
    [{ lat: "43.66", lon: "west" }],
    [{ lat: "NaN", lon: "Infinity" }],
    [{ lat: "4e1", lon: "-79.39" }],
    [{ lat: ["43.66", "44"], lon: "-79.39" }],
  ])("%j isn't a point", (query) => expect(middleIn(query)).toBeNull());

  it("says when the point is outside Toronto", () => {
    expect(middleIn({ lat: "45.5", lon: "-73.6" })).toBe("outside");
    expect(middleIn({ lat: "-79.39", lon: "43.66" })).toBe("outside");
  });
});

it("looks again only after a real move", () => {
  expect(hasMoved([-79.392, 43.6605], [-79.3921, 43.6606])).toBe(false);
  expect(hasMoved([-79.392, 43.6605], [-79.392, 43.662])).toBe(true);
  expect(hasMoved([-79.392, 43.6605], [-79.39, 43.6605])).toBe(true);
});
