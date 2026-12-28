import { expect, it } from "vitest";
import { ringStep } from "@/lib/map/docks";

it.each([
  ["none", 0, 20, 0],
  ["one of many", 1, 40, 1],
  ["half", 10, 10, 6],
  ["all but one", 40, 1, 11],
  ["all", 20, 0, 12],
  ["a dock that is shut", 0, 0, 0],
])("a dock's ring fills with its bikes: %s", (_name, bikes, docks, step) => {
  expect(ringStep(bikes, docks)).toBe(step);
});
