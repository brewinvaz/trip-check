import { describe, expect, test } from "vitest";
import { networkOf, readCode, readEmail, waitBefore } from "@/lib/server/signin-rules";

describe("reading what people type", () => {
  test("an address is written one way", () => {
    expect(readEmail("  You@Example.COM ")).toBe("you@example.com");
    expect(readEmail("a.b+c@mail.example.ca")).toBe("a.b+c@mail.example.ca");
  });
  test.each([
    "",
    "you",
    "you@example",
    "you@@example.com",
    "a b@example.com",
    "a@b.com,c@d.com",
    "yo\0u@example.com",
    "yo\ud83du@example.com",
    7,
  ])("%s isn't an address", (value) => expect(readEmail(value)).toBeNull());
  test("a code can have spaces, but always six digits", () => {
    expect(readCode(" 012 345 ")).toBe("012345");
    for (const value of ["12345", "1234567", "12345a", 123456]) expect(readCode(value)).toBeNull();
  });
});

describe("sending limits", () => {
  const every = (count: number, seconds: number) =>
    Array.from({ length: count }, (_, n) => 60 + n * seconds);
  test("one every 30 seconds", () => {
    expect(waitBefore([], [])).toBeNull();
    expect(waitBefore([12], [12])).toEqual({ code: "too_soon", seconds: 18 });
    expect(waitBefore([30], [30])).toBeNull();
  });
  test("6 an hour for an address", () => {
    expect(waitBefore(every(5, 60), [])).toBeNull();
    expect(waitBefore(every(6, 60), [])).toEqual({ code: "too_many", seconds: 3240 });
    expect(waitBefore([...every(5, 60), 3600], [])).toBeNull();
  });
  test("100 an hour for a network", () => {
    expect(waitBefore([], every(99, 10))).toBeNull();
    expect(waitBefore([], every(100, 10))).toEqual({ code: "too_many", seconds: 2550 });
  });
});

describe("the network a request came from", () => {
  const from = (value?: string) =>
    networkOf(new Headers(value ? { "x-forwarded-for": value } : {}));
  test("only the last hop counts, because people can make up the others", () => {
    expect(from("1.1.1.1, 203.0.113.9")).toBe("203.0.113.9");
    expect(from("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(from()).toBe("unknown");
  });
  test("the visitor's own address comes first, so visitors never share one limit", () => {
    const headers = new Headers({ "x-real-ip": "198.51.100.7", "x-forwarded-for": "203.0.113.9" });
    expect(networkOf(headers)).toBe("198.51.100.7");
  });
  test("one IPv6 home is one network", () => {
    expect(from("2001:db8:0:7::1")).toBe("2001:db8:0:7");
    expect(from("2001:0DB8::7:a:b:c:d")).toBe("2001:db8:0:7");
    expect(from("2001:db8:0:8::1")).not.toBe(from("2001:db8:0:7::1"));
  });
});
