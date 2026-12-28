import { describe, expect, it } from "vitest";
import { firstSentence, withRoutes } from "@/lib/commutes/reason";

describe("a reason starts with its route", () => {
  it("adds the route that the words leave out", () => {
    expect(withRoutes("Detour via Queen St", ["504"])).toBe("504: Detour via Queen St");
    expect(withRoutes("No service", ["Line 2", "Line 1"])).toBe("Line 2 and Line 1: No service");
  });

  it("doesn't say a route twice", () => {
    for (const text of [
      "504: Detour via Church St",
      "504 King: Detour via Church St",
      "504B King: Detour via Church St",
      "501, 504: Detour via Church St",
      "504 King is on detour",
    ]) {
      expect(withRoutes(text, ["504"])).toBe(text);
    }
    const line = "Line 1 (Yonge-University): No service";
    expect(withRoutes(line, ["Line 1"])).toBe(line);
  });

  it("names every route when the words name only one", () => {
    expect(withRoutes("504 King: Detour", ["501", "504"])).toBe("501 and 504: Detour");
  });

  it("isn't fooled by another number at the start", () => {
    expect(withRoutes("10 minute delays until 5:30 pm", ["Line 1"])).toBe(
      "Line 1: 10 minute delays until 5:30 pm",
    );
    expect(withRoutes("2 stops are closed", ["25"])).toBe("25: 2 stops are closed");
  });
});

describe("a note", () => {
  it("is only the first sentence", () => {
    expect(
      firstSentence(
        "St. Clair: elevator out of service for maintenance. It is expected back December 31, 2026",
      ),
    ).toBe("St. Clair: elevator out of service for maintenance");
    expect(firstSentence("Slower trains from King to Union")).toBe(
      "Slower trains from King to Union",
    );
  });
});
