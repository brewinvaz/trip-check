import { expect, test } from "vitest";
import { stationNamed, stationsBetween } from "@/lib/feeds/alert-places";

const named = (name: string) => ({ id: name.toLowerCase().replace(/\W+/g, "-"), name });
const stations = [
  "Vaughan Metropolitan Centre",
  "St Clair West",
  "Union",
  "King",
  "Bloor-Yonge",
  "St Clair",
  "Eglinton",
  "Sheppard-Yonge",
  "Bay",
].map(named);
const line = { stationIds: stations.slice(0, 8).map((station) => station.id) };

test("finds stations by their short names", () => {
  expect(stationNamed("St Clair", stations)?.id).toBe("st-clair");
  expect(stationNamed("St. Clair Station", stations)?.id).toBe("st-clair");
  expect(stationNamed("Vaughan", stations)?.id).toBe("vaughan-metropolitan-centre");
  expect(stationNamed("Bloor-Yonge", stations)?.id).toBe("bloor-yonge");
});

test("a name that fits two stations, or none, is nobody's", () => {
  expect(stationNamed("Yonge", stations)).toBeNull();
  expect(stationNamed("Dufferin", stations)).toBeNull();
  expect(stationNamed("", stations)).toBeNull();
});

test("covers every station in between, in the order of travel", () => {
  expect(stationsBetween("Union", "St Clair", line, stations)).toEqual([
    "union",
    "king",
    "bloor-yonge",
    "st-clair",
  ]);
  expect(stationsBetween("King", "Union", line, stations)).toEqual(["king", "union"]);
});

test("uses the one end it knows, and nothing when it knows neither", () => {
  expect(stationsBetween("King", "Nowhere", line, stations)).toEqual(["king"]);
  expect(stationsBetween("Nowhere", null, line, stations)).toEqual([]);
  expect(stationsBetween("Bay", "Bay", line, stations)).toEqual([]);
});
