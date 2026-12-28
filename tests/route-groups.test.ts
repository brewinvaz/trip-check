import { describe, expect, it } from "vitest";
import { findRoutes, groupOf } from "@/components/route/groups";
import type { Route } from "@/lib/types";

const route = (id: string, name: string, mode: Route["mode"], tags: Route["tags"] = []): Route => ({
  id,
  name,
  mode,
  tags,
  color: "",
  textColor: "",
});
const routes = [
  route("504", "King", "streetcar"),
  route("925", "Don Mills Express", "bus", ["express"]),
  route("100", "Flemingdon Park", "bus"),
  route("25", "Don Mills", "bus"),
  route("304", "King", "streetcar", ["night"]),
  route("1", "Yonge-University", "subway"),
];
const ids = (text: string, only: Parameters<typeof findRoutes>[2] = "all") =>
  findRoutes(routes, text, only).flatMap((group) => group.routes.map(({ id }) => id));

describe("browsing routes", () => {
  it("puts each route in one group", () => {
    expect(routes.map(groupOf)).toEqual(["streetcar", "express", "bus", "bus", "night", "subway"]);
  });

  it("lists the groups in order, and routes by number", () => {
    expect(ids("")).toEqual(["1", "504", "925", "25", "100", "304"]);
  });

  it("finds by number, name or both", () => {
    expect(ids("25")).toEqual(["25"]);
    expect(ids("king")).toEqual(["504", "304"]);
    expect(ids("king 5")).toEqual(["504"]);
    expect(ids("line 1")).toEqual(["1"]);
    expect(ids("nowhere")).toEqual([]);
  });

  it("keeps to one group", () => {
    expect(ids("king", "night")).toEqual(["304"]);
  });
});
