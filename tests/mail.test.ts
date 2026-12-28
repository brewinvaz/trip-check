import { expect, test } from "vitest";
import { codeEmail } from "@/lib/server/mail-code";

test("the code is one piece of text in the email, so it copies in one go", () => {
  const { subject, text, html } = codeEmail("012345");
  expect(subject).toContain("012345");
  expect(text).toContain("012345");
  expect(html.split(">012345</p>")).toHaveLength(2);
});
