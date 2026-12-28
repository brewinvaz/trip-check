import { LineDot, RouteBadge } from "@/components/ui";
import type { Mode } from "@/lib/types";

/** A line's circle or a route's number. */
export function RideMark({ routeId, mode }: { routeId: string; mode: Mode }) {
  return mode === "subway" ? (
    <LineDot id={routeId} size={30} />
  ) : (
    <RouteBadge id={routeId} mode={mode} />
  );
}
