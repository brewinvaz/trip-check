import { beforeEach, describe, expect, it, vi } from "vitest";
import { planRide } from "@/lib/server/plans";
import * as timetable from "@/lib/server/timetable";
import type { RideOption } from "@/lib/types";
import { king, streetcar } from "./fixtures";

vi.mock("@/lib/server/timetable");

/** From the third stop, a branch goes back to the first one. */
const option: RideOption = {
  routeId: "504",
  mode: "streetcar",
  directionId: 0,
  towards: "Dundas West Station",
  fromId: "w3",
  fromName: "King St at Bay St",
  to: ["w4", "w1"].map((id) => ({ id, name: id, place: { kind: "stop", id } })),
};

beforeEach(() => {
  vi.mocked(timetable.getRoute).mockImplementation(async (id) => (id === "504" ? king : null));
  vi.mocked(timetable.rideOptions).mockResolvedValue([option]);
});

describe("a ride on a route with branches", () => {
  it("can be made when the builder offers it, whatever the order of the joined list", async () => {
    expect((await planRide(streetcar("w3", "w1")))?.placeIds).toEqual(["w3", "w4", "w1"]);
  });

  it("can't be made when the builder doesn't offer it", async () => {
    expect(await planRide(streetcar("w3", "w2"))).toBeNull();
    expect(await planRide({ ...streetcar(), routeId: "999" })).toBeNull();
  });
});
