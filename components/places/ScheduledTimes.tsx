import Link from "next/link";
import type { Route, Scheduled } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Card, Mark, RouteBadge } from "../ui";
import { clockOrDay } from "./arrivals";

/** Clock times from the timetable, for routes with nothing live coming. */
export function ScheduledTimes({
  scheduled,
  routes,
  now,
}: {
  scheduled: Scheduled[];
  routes: Route[];
  now: number;
}) {
  const ahead = scheduled
    .map((row) => ({ ...row, times: row.times.filter((at) => Date.parse(at) > now).slice(0, 3) }))
    .filter(({ times }) => times.length > 0)
    .sort((a, b) => Date.parse(a.times[0] ?? "") - Date.parse(b.times[0] ?? ""));
  if (ahead.length === 0) return null;
  return (
    <Card className="py-1.5">
      <h2 className="sr-only">Scheduled times</h2>
      <ul className="list-none divide-y divide-line p-0">
        {ahead.map(({ routeId, towards, times: [first, ...later] }) => (
          <li key={`${routeId}:${towards}`}>
            <Link
              href={`/routes/${routeId}`}
              className="opens -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2.5 text-ink no-underline"
            >
              <RouteBadge
                id={routeId}
                mode={routes.find(({ id }) => id === routeId)?.mode ?? "bus"}
                className="min-w-[44px]"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Towards {towards}</span>
                <Mark icon="clock">Scheduled</Mark>
              </span>
              <span className="flex-none text-right leading-tight">
                <b className="font-semibold tabular-nums">{first && clockOrDay(first, now)}</b>
                {later.map((at) => (
                  <span key={at} className="block text-[13px] text-mute tabular-nums">
                    {clockOrDay(at, now)}
                  </span>
                ))}
              </span>
              <Arrow className="-ml-1" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
