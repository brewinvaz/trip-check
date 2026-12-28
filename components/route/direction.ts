import type { Direction, RoutePath } from "@/lib/types";

/** The address says "1", or a word from an alert, like "westbound". */
export function directionIn(
  asked: string | string[] | undefined,
  paths: Pick<RoutePath, "directionId" | "name">[],
): Direction {
  if (asked === "1") return 1;
  return paths.find(({ name }) => name.toLowerCase() === asked)?.directionId ?? 0;
}
