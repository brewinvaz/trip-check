import { describe, expect, it } from "vitest";
import { onTimeText } from "@/components/lines/on-time";
import type { OnTime } from "@/lib/types";

const answer: OnTime = {
  feed: { state: "live", updatedAt: null },
  measured: 1527,
  early: 117,
  onTime: 1191,
  late: 143,
  veryLate: 76,
};

describe("the on-time figure", () => {
  it("is the share on time, with the count behind it", () => {
    const text = onTimeText(answer);
    expect(text?.percent).toBe("78%");
    expect(text?.of).toBe("1,191 of 1,527 vehicles");
    expect(text?.parts.map(({ word, count }) => `${word} ${count}`)).toEqual([
      "Early 117",
      "On time 1191",
      "Late 143",
      "Very late 76",
    ]);
  });

  it("isn't given when there is nothing live to measure", () => {
    expect(onTimeText(null)).toBeNull();
    expect(onTimeText({ ...answer, measured: 0 })).toBeNull();
    expect(onTimeText({ ...answer, feed: { state: "stale", updatedAt: null } })).toBeNull();
  });
});
