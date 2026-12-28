import { expect, test } from "vitest";
import { ownPath } from "@/lib/own-path";

test("signing in goes on to our own pages, with their questions", () => {
  expect(ownPath("/commutes/new?from=stop#top")).toBe("/commutes/new?from=stop#top");
});

test.each([
  "https://example.com",
  "//example.com",
  "/\\example.com",
  "/\t/example.com",
  "javascript:alert(1)",
  "you",
  "/api/me/export",
  undefined,
  ["/you"],
])("%s goes Home", (value) => expect(ownPath(value)).toBe("/"));
