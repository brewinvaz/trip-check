import Link from "next/link";
import type { Route, Stop } from "@/lib/types";
import { Arrow, Fold } from "../Arrow";
import { Card, RouteBadge } from "../ui";

/** The buses and streetcars at a station, and the stops they leave from. */
export function Connections({ routes, stops }: { routes: Route[]; stops: Stop[] }) {
  if (routes.length === 0) return null;
  return (
    <Card className="grid gap-1.5">
      <h2 className="font-semibold text-[16px]">Also here</h2>
      <ul className="flex list-none flex-wrap gap-2 p-0">
        {routes.map(({ id, mode, name }) => (
          <li key={id}>
            <Link
              href={`/routes/${encodeURIComponent(id)}`}
              aria-label={`${id} ${name}`}
              className="opens flex min-h-11 items-center gap-1 rounded-[14px] border border-line bg-inner pr-2 pl-2.5 no-underline"
            >
              <RouteBadge id={id} mode={mode} className="min-w-[44px]" />
              <Arrow />
            </Link>
          </li>
        ))}
      </ul>
      {stops.length > 0 && (
        <details>
          <summary className="opens -mx-2 flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-2 font-semibold text-sm text-teal">
            Next arrivals at each stop
            <Fold />
          </summary>
          <ul className="list-none divide-y divide-line p-0">
            {stops.map((stop) => (
              <li key={stop.id}>
                <Link
                  href={`/stops/${encodeURIComponent(stop.id)}`}
                  className="opens -mx-2 flex min-h-12 items-center gap-2 rounded-xl px-2 py-2 text-ink no-underline"
                >
                  <span className="min-w-0 flex-1">
                    {stop.name}
                    <span className="block text-[13.5px] text-mute">Stop {stop.id}</span>
                  </span>
                  <span className="flex max-w-[45%] flex-wrap justify-end gap-1.5">
                    {routes
                      .filter(({ id }) => stop.routeIds.includes(id))
                      .slice(0, 4)
                      .map(({ id, mode }) => (
                        <RouteBadge key={id} id={id} mode={mode} />
                      ))}
                  </span>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
