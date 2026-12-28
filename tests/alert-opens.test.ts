import { expect, test } from "vitest";
import { opensOf } from "@/components/alerts/opens";
import { directionIn } from "@/components/route/direction";
import type { Alert } from "@/lib/types";

const alert = (parts: Partial<Alert>): Alert => ({
  id: "a",
  keys: [],
  kind: "detour",
  disruption: true,
  mode: "streetcar",
  routeIds: ["504"],
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "504 King: Detour",
  description: "",
  startsAt: null,
  endsAt: null,
  ...parts,
});

test("an alert about one route opens it, the way the alert says", () => {
  expect(opensOf(alert({}), undefined).card).toEqual({
    href: "/routes/504",
    says: "Opens route 504",
  });
  expect(opensOf(alert({ direction: "Westbound" }), undefined).card?.href).toBe(
    "/routes/504?direction=westbound",
  );
});

test("an alert about a line opens the line, with no direction because lines have none", () => {
  const { card } = opensOf(
    alert({ mode: "subway", routeIds: ["1"], stationIds: ["a", "b"], direction: "Northbound" }),
    undefined,
  );
  expect(card).toEqual({ href: "/routes/1", says: "Opens Line 1" });
});

test("an elevator alert opens its station, even where two lines meet", () => {
  const lift = alert({ kind: "access", routeIds: ["1", "2"], stationIds: ["st-george"] });
  expect(opensOf(lift, "/routes/1").card?.href).toBe("/stations/st-george");
  expect(opensOf(lift, "/stations/st-george")).toEqual({ card: null, routeIds: [] });
});

test("an alert never opens the page it is on", () => {
  expect(opensOf(alert({ direction: "Westbound" }), "/routes/504").card).toBeNull();
  expect(opensOf(alert({}), "/stops/123").card?.href).toBe("/routes/504");
});

test("several routes are for picking from, and no route opens nothing", () => {
  expect(opensOf(alert({ routeIds: ["504", "501"] }), undefined)).toEqual({
    card: null,
    routeIds: ["504", "501"],
  });
  expect(opensOf(alert({ routeIds: [] }), undefined)).toEqual({ card: null, routeIds: [] });
});

test("the address can name the direction by number or by word", () => {
  const paths = [
    { directionId: 0, name: "Westbound" },
    { directionId: 1, name: "Eastbound" },
  ] as const;
  expect(directionIn("1", [...paths])).toBe(1);
  expect(directionIn("eastbound", [...paths])).toBe(1);
  expect(directionIn("westbound", [...paths])).toBe(0);
  expect(directionIn("sideways", [...paths])).toBe(0);
  expect(directionIn(undefined, [])).toBe(0);
});
