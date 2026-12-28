import { expect, test } from "vitest";
import { summaryOf } from "@/components/lines/states";
import type { LineStatus } from "@/lib/types";

const lines = (states: Record<string, LineStatus["state"]>): LineStatus[] =>
  Object.entries(states).map(([lineId, state]) => ({ lineId, state, reason: null }));

test("names the one line that is disrupted", () => {
  expect(summaryOf(lines({ "1": "slow_zones", "5": "disrupted" }))).toBe(
    "Line 5 Eglinton is disrupted",
  );
});

test("lists the lines when several are disrupted", () => {
  expect(summaryOf(lines({ "1": "disrupted", "2": "disrupted", "5": "disrupted" }))).toBe(
    "Lines 1, 2 and 5 are disrupted",
  );
});

test("slow zones alone are not a disruption", () => {
  expect(summaryOf(lines({ "1": "slow_zones", "2": "normal" }))).toBe("No disruptions right now");
});

test("never says all is well when a line can't be checked", () => {
  expect(summaryOf(lines({ "1": "normal", "2": "unknown" }))).toBe(
    "We can't check every line right now",
  );
  expect(summaryOf(lines({ "1": "unknown", "2": "unknown" }))).toBe(
    "We can't check the lines right now",
  );
});
