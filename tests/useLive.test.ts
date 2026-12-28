import { describe, expect, it } from "vitest";
import { mightPass } from "@/lib/client/useLive";

describe("a refresh that failed", () => {
  it("might pass when nothing answered, or the server was busy or broken", () => {
    expect([0, 429, 500, 502, 503].map(mightPass)).toEqual([true, true, true, true, true]);
  });

  it("is an answer when the server says signed out, gone or wrong", () => {
    expect([400, 401, 403, 404, 409].map(mightPass)).toEqual([false, false, false, false, false]);
  });
});
