import { describe, expect, it } from "vitest";
import { sourceText } from "@/components/sources/words";

const now = Date.parse("2026-12-28T21:00:00Z");

describe("how fresh a source is", () => {
  it("says live, and how long ago", () => {
    expect(sourceText("alerts", { state: "live", updatedAt: "2026-12-28T20:59:52Z" }, now)).toEqual(
      {
        word: "Live",
        tone: "ok",
        updated: "Updated 8 s ago",
      },
    );
  });

  it("gives the day when it stopped before today", () => {
    const { word, updated } = sourceText(
      "alerts",
      { state: "stale", updatedAt: "2026-12-27T15:00:00Z" },
      now,
    );
    expect(word).toBe("Out of date");
    expect(updated).toBe("Updated at 10:00 am on Dec 27");
  });

  it("doesn't blame train times that nobody has asked for", () => {
    const { word, tone } = sourceText("trains", { state: "stale", updatedAt: null }, now);
    expect([word, tone]).toEqual(["Not asked lately", "mute"]);
  });

  it("doesn't make up a time", () => {
    expect(sourceText("alerts", { state: "down", updatedAt: null }, now).updated).toBe(
      "No update yet",
    );
  });
});
