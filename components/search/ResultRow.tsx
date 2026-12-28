import type { ReactNode } from "react";
import { Arrow } from "../Arrow";
import { LineDot, RouteBadge } from "../ui";
import type { Result } from "./results";

const SHOWN = 4;

function Badge({ id, mode }: Result["routes"][number]) {
  return mode === "subway" ? (
    <LineDot id={id} size={28} />
  ) : (
    <RouteBadge id={id} mode={mode} className="min-w-[44px]" />
  );
}

/** What a search or the list of nearby stops shows for one place. */
export function ResultRow({ result, end }: { result: Result; end?: ReactNode }) {
  const { kind, name, detail, routes } = result;
  const [route] = routes;
  if (kind === "route")
    return (
      <span className="flex min-h-14 items-center gap-3 py-2">
        {route && <Badge {...route} />}
        <span className="min-w-0 flex-1 font-medium">{name}</span>
        {detail && <span className="flex-none text-[13.5px] text-mute">{detail}</span>}
        {end}
        <Arrow />
      </span>
    );
  return (
    <span className="flex min-h-16 items-center gap-3 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{name}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[13.5px] text-mute">
          {detail && <span className="mr-1">{detail}</span>}
          {routes
            .slice(0, SHOWN)
            .map(({ id, mode }) =>
              mode === "subway" ? (
                <LineDot key={id} id={id} size={22} />
              ) : (
                <RouteBadge key={id} id={id} mode={mode} />
              ),
            )}
          {routes.length > SHOWN && <span>and {routes.length - SHOWN} more</span>}
        </span>
      </span>
      {end}
      <Arrow />
    </span>
  );
}
