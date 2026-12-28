import { describe, expect, it } from "vitest";
import { statusOf } from "@/components/lines/states";

describe("a line's status", () => {
  it("is what the answer says", () => {
    const answer = [{ lineId: "2", state: "slow_zones" as const, reason: "Slower near Keele" }];
    expect(statusOf("2", answer)).toEqual(answer[0]);
  });

  it("is never normal when nothing is known about it", () => {
    expect(statusOf("1", null).state).toBe("unknown");
    expect(statusOf("1", []).state).toBe("unknown");
  });
});
