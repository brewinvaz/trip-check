import { describe, expect, it } from "vitest";
import { dots, signPicture } from "@/lib/sign";

describe("the sign on an error page", () => {
  it("draws a letter dot by dot", () => {
    expect(dots("T", 0, 0)).toBe(
      "M0 0h.01M1 0h.01M2 0h.01M3 0h.01M4 0h.01M2 1h.01M2 2h.01M2 3h.01M2 4h.01M2 5h.01M2 6h.01",
    );
  });

  it("draws each dot as four when the letters are twice the size", () => {
    expect(dots("4", 0, 0, 2).match(/M/g)).toHaveLength(
      4 * (dots("4", 0, 0).match(/M/g)?.length ?? 0),
    );
  });

  it("knows every letter that the signs use", () => {
    for (const letter of "404500NOTINOUTOFSERVICE") expect(dots(letter, 0, 0)).not.toBe("");
  });

  it("is a picture that needs no other file", () => {
    expect(signPicture(500)).toMatch(/^data:image\/svg\+xml,%3Csvg/);
  });
});
