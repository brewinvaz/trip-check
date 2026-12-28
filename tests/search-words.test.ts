import { describe, expect, it } from "vitest";
import { rank, wordsOf } from "@/lib/server/timetable/search";

const find = (typed: string, names: string[]) =>
  names
    .map((name) => ({ name, at: rank(wordsOf(typed), wordsOf(name)) }))
    .filter(({ at }) => at !== null)
    .sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
    .map(({ name }) => name);

describe("words that names shorten", () => {
  it.each([
    ["yonge stree", "yonge street", "Yonge St at Queen St East"],
    ["dufferin aven", "dufferin avenue", "Wilson Ave at Dufferin St"],
    ["spadina boul", "spadina boulevard", "Spadina Ave at Bremner Blvd"],
    ["moun", "mount", "Mount Dennis"],
    ["sain clair", "saint clair", "St Clair West"],
  ])("finds the same for %s as for %s", (half, whole, name) => {
    const names = [name, "Bay Rd at Front Cres", "Union Station"];
    expect(find(half, names)).toEqual([name]);
    expect(find(whole, names)).toContain(name);
  });

  it("finds St Clair and streets for st", () => {
    expect(find("st", ["Union", "Queen St", "St Clair"])).toEqual(["St Clair", "Queen St"]);
  });

  it("puts a name with the letters as typed first", () => {
    const names = ["Mount Dennis", "Broadview Ave at Mountstephen St"];
    expect(find("moun", names)).toEqual(names.toReversed());
  });

  it("doesn't guess from one or two letters", () => {
    expect(find("ro", ["Keele Rd", "Roncesvalles Ave"])).toEqual(["Roncesvalles Ave"]);
  });
});
