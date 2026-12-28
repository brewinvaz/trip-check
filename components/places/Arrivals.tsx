import Link from "next/link";
import { clock, minutesUntil } from "@/lib/time";
import type { Arrival, FeedStatus, Route } from "@/lib/types";
import { Card, Crowding, Lateness, Minutes, RouteBadge, Source } from "../ui";
import { groupArrivals } from "./arrivals";

function ArrivalRow({ arrival, now }: { arrival: Arrival; now: number }) {
  const { routeId, mode, towards, at, crowding, lateness, vehicleId } = arrival;
  const row = (
    <>
      <RouteBadge id={routeId} mode={mode} className="min-w-[44px]" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">Towards {towards}</span>
        {(crowding || lateness !== null) && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <Crowding level={crowding} />
            <Lateness seconds={lateness} />
          </span>
        )}
      </span>
      <Minutes value={minutesUntil(at, now)} at={clock(at)} />
    </>
  );
  const look = "flex min-h-16 items-center gap-3 py-2.5 text-ink no-underline";
  return vehicleId ? (
    <Link href={`/vehicles/${encodeURIComponent(vehicleId)}`} className={look}>
      {row}
    </Link>
  ) : (
    <div className={look}>{row}</div>
  );
}

/** The next buses and streetcars, by route and direction. */
export function Arrivals({
  arrivals,
  routes,
  feed,
  now,
}: {
  arrivals: Arrival[];
  routes: Route[];
  feed: FeedStatus;
  now: number;
}) {
  const groups = groupArrivals(arrivals);
  const only = groups.length === 1;
  return (
    <Card className="grid gap-2.5 py-2">
      <h2 className="sr-only">Next arrivals</h2>
      {groups.map((group) => {
        const route = routes.find(({ id }) => id === group.routeId);
        return (
          <ul
            key={group.key}
            aria-label={`${group.routeId} ${route?.name ?? ""}`}
            className={`list-none divide-y divide-line p-0 ${only ? "" : "inner px-3 first-of-type:mt-2"}`}
          >
            {group.arrivals.map((arrival) => (
              <li key={arrival.tripId}>
                <ArrivalRow arrival={arrival} now={now} />
              </li>
            ))}
          </ul>
        );
      })}
      <div className={`pb-2 ${only ? "border-line border-t pt-3" : ""}`}>
        <Source feed={feed} now={now} />
      </div>
    </Card>
  );
}
