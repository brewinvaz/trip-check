import type { Route } from "@/lib/types";

export const GROUPS = [
  { id: "subway", name: "Subway" },
  { id: "streetcar", name: "Streetcar" },
  { id: "express", name: "Express bus" },
  { id: "bus", name: "Bus" },
  { id: "night", name: "Night" },
] as const;
export type GroupId = (typeof GROUPS)[number]["id"];

/** Each route is in one group. Night comes first, because a night streetcar is of no use at noon. */
export function groupOf({ mode, tags }: Pick<Route, "mode" | "tags">): GroupId {
  if (tags.includes("night")) return "night";
  if (tags.includes("express")) return "express";
  return mode;
}

/** The routes that fit, in groups and by number. A number finds routes that start with it. */
export function findRoutes(routes: Route[], text: string, only: GroupId | "all") {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (route: Route) => {
    const name = `${route.mode === "subway" ? "line " : ""}${route.name}`.toLowerCase();
    return words.every((word) => route.id.toLowerCase().startsWith(word) || name.includes(word));
  };
  const found = routes.filter(fits);
  return GROUPS.filter(({ id }) => only === "all" || id === only)
    .map((group) => ({
      ...group,
      routes: found
        .filter((route) => groupOf(route) === group.id)
        .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
    }))
    .filter((group) => group.routes.length > 0);
}
