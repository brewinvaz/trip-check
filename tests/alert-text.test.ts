import { describe, expect, test } from "vitest";
import { aboutPlace, aboutRoute, endsIn, kindInWords, plain, wayIn } from "@/lib/feeds/alert-text";

describe("plain", () => {
  test("drops the route in front", () => {
    expect(plain("935 Jane Express: Detour via Wilson Ave and Keele St due to a collision.")).toBe(
      "Detour via Wilson Ave and Keele St due to a collision",
    );
  });
  test("shortens slow zones", () => {
    const text =
      "Subway trains will move slower than usual northbound from St Andrew to Osgoode stations while we work on track issues Thank you for your patience.";
    expect(plain(text)).toBe("Slower trains northbound from St Andrew to Osgoode");
  });
  test("ends before the thanks, whatever comes after them", () => {
    const text =
      "Delays between Mount Dennis and Forest Hill stations while the maintainer fixes a signal issue Thank you for your patience. Line 5 is owned by Metrolinx.";
    expect(plain(text)).toBe(
      "Delays between Mount Dennis and Forest Hill stations while the maintainer fixes a signal issue",
    );
  });
  test("ends the sentence before the shuttle buses, once", () => {
    const text =
      "No service between Norfinch Oakdale and Driftwood stations due to a security incident";
    const fixed = `${text}. Shuttle buses are on the way`;
    expect(plain(`${text} Shuttle buses are on the way. Thank you for your patience.`)).toBe(fixed);
    expect(plain(`${fixed}.`)).toBe(fixed);
  });
  test("drops equipment codes and thanks", () => {
    expect(plain("Elevator 4B1L out of service. Thank you for your understanding.")).toBe(
      "Elevator out of service",
    );
  });
});

test("finds what a sentence is about", () => {
  expect(aboutRoute("Line 2 Bloor-Danforth: Bypass eastbound at Broadview")).toBe("2");
  expect(aboutRoute("504 King: Detour westbound via Church St")).toBe("504");
  expect(aboutRoute("Detour via Church St")).toBeNull();
  expect(aboutPlace("Castle Frank: Escalator out of service")).toBe("Castle Frank");
});

test("finds one way, and none when there are two", () => {
  expect(wayIn("Detour eastbound via King St E")).toBe("Eastbound");
  expect(wayIn("Northbound To Vaughan")).toBe("Northbound");
  expect(wayIn("Detour eastbound and westbound via King St E")).toBeNull();
  expect(wayIn("Both ways")).toBeNull();
});

test("tells the kind from the words", () => {
  expect(kindInWords("Detour northbound via Runnymede Rd")).toBe("detour");
  expect(kindInWords("Trains are not stopping at Broadview Station")).toBe("bypass");
  expect(kindInWords("No service near Lake Shore Blvd")).toBe("closure");
  expect(kindInWords("No subway service between Queen and Union")).toBe("closure");
  expect(kindInWords("Delays of up to 10 minutes")).toBe("delay");
  expect(kindInWords("Elevator out of service")).toBe("access");
  expect(kindInWords("Have a good day")).toBe("other");
});

test("finds the ends of a stretch", () => {
  expect(endsIn("No service between St Clair and Bloor-Yonge stations")).toEqual([
    "St Clair",
    "Bloor-Yonge",
  ]);
  expect(endsIn("Bypass eastbound at Broadview Station")).toEqual(["Broadview", "Broadview"]);
  expect(endsIn("Detour via King St E")).toBeNull();
});
