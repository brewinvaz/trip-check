import Link from "next/link";
import type { Route, Stop } from "@/lib/types";
import { Card, RouteBadge } from "../ui";

/** The buses and streetcars at a station, and the stops they leave from. */
export function Connections({ routes, stops }: { routes: Route[]; stops: Stop[] }) {
  if (routes.length === 0) return null;
  return (
    <Card className="grid gap-1.5">
      <h2 className="font-semibold text-[16px]">Also here</h2>
      <ul className="-mx-1.5 flex list-none flex-wrap p-0">
        {routes.map(({ id, mode, name }) => (
          <li key={id}>
            <Link
              href={`/routes/${encodeURIComponent(id)}`}
              aria-label={`${id} ${name}`}
              className="grid min-h-11 min-w-11 place-items-center px-1.5 no-underline"
            >
              <RouteBadge id={id} mode={mode} className="min-w-[44px]" />
            </Link>
          </li>
        ))}
      </ul>
      {stops.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-sm text-teal">
            Next arrivals at each stop
          </summary>
          <ul className="list-none divide-y divide-line p-0">
            {stops.map((stop) => (
              <li key={stop.id}>
                <Link
                  href={`/stops/${encodeURIComponent(stop.id)}`}
                  className="flex min-h-12 flex-wrap items-center gap-2 py-2 text-ink no-underline"
                >
                  <span className="min-w-0 flex-1">
                    {stop.name}
                    <span className="block text-[13.5px] text-mute">Stop {stop.id}</span>
                  </span>
                  {routes
                    .filter(({ id }) => stop.routeIds.includes(id))
                    .slice(0, 4)
                    .map(({ id, mode }) => (
                      <RouteBadge key={id} id={id} mode={mode} />
                    ))}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
