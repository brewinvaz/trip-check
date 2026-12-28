import { describe, expect, it } from "vitest";
import { planSubway, planSurface } from "@/lib/commutes/plan";
import { king, line1, planned, stations, streetcar, train } from "./fixtures";

describe("what the timetable knows about a ride", () => {
  it("has every stop from the first to the last", () => {
    expect(planned(streetcar("w2", "w4"))).toMatchObject({
      label: "504",
      fromName: "King St at Church St",
      toName: "King St at Spadina Ave",
      towards: "Dundas West Station",
      placeIds: ["w2", "w3", "w4"],
    });
  });

  it("puts the direction of a train right, and names the end it goes towards", () => {
    expect(planned(train("1", "union", "bloor-yonge"))).toMatchObject({
      label: "Line 1",
      towards: "Finch",
      placeIds: ["union", "king", "bloor-yonge"],
      ride: { directionId: 1 },
    });
  });

  it("turns around at Union on Line 1, and goes east or west on the others", () => {
    expect(planned(train("1", "king", "osgoode")).headings).toEqual([
      "Southbound",
      "Northbound",
      "Northbound",
      "Northbound",
    ]);
    expect(planned(train("1", "osgoode", "king")).headings.slice(0, 3)).toEqual([
      "Southbound",
      "Southbound",
      "Northbound",
    ]);
    expect(planned(train("2", "pape", "bloor-yonge")).headings[0]).toBe("Westbound");
    expect(planned(train("2", "bloor-yonge", "pape")).headings[0]).toBe("Eastbound");
  });

  it("is nothing for a ride that can't be made", () => {
    expect(planSurface(streetcar("w4", "w1"), king)).toBeNull();
    expect(planSurface(streetcar("w1", "gone"), king)).toBeNull();
    expect(planSurface(streetcar(), null)).toBeNull();
    expect(planSubway(train("1", "union", "union"), line1, stations)).toBeNull();
    expect(planSubway(train("1", "union", "pape"), line1, stations)).toBeNull();
    expect(planSubway(train("3", "union", "king"), undefined, stations)).toBeNull();
  });

  it("follows a loop back to the stop where it began", () => {
    const [there] = king.paths;
    if (!there) throw new Error("no path");
    const loop = { ...king, paths: [{ ...there, stopIds: ["w1", "w2", "w1"] }] };
    expect(planSurface(streetcar("w2", "w1"), loop)?.placeIds).toEqual(["w2", "w1"]);
  });
});
