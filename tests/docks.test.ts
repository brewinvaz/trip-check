import { expect, test } from "vitest";
import { readDocks } from "@/lib/feeds/docks";

const place = {
  station_id: "7000",
  name: "Fort York  Blvd / Capreol Ct",
  lat: 43.6397,
  lon: -79.396143,
};
const count = {
  station_id: "7000",
  status: "IN_SERVICE",
  num_bikes_available: 2,
  num_docks_available: 44,
  is_renting: 1,
  is_returning: 1,
};

test("joins a dock's place with its bikes", () => {
  expect(readDocks([place], [count])).toEqual([
    {
      id: "7000",
      name: "Fort York Blvd / Capreol Ct",
      lat: 43.6397,
      lon: -79.39614,
      bikes: 2,
      docks: 44,
    },
  ]);
});

test("counts nothing that people can't take or return", () => {
  const [closed] = readDocks([place], [{ ...count, is_renting: 0, is_returning: 0 }]);
  expect(closed).toMatchObject({ bikes: 0, docks: 0 });
});

test("leaves out docks that are closed or in no known place", () => {
  expect(readDocks([place], [{ ...count, status: "PLANNED" }])).toEqual([]);
  expect(readDocks([], [count])).toEqual([]);
});
