import Link from "next/link";
import { clock, minutesUntil } from "@/lib/time";
import type { Arrival, FeedStatus, Route } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Icon } from "../Icon";
import { Card, Crowding, Lateness, Minutes, RouteBadge, Source } from "../ui";
import { groupArrivals } from "./arrivals";

/** It keeps its place, crossed out and in words, so nobody waits for it. */
function CancelledRow({ arrival: { routeId, mode, towards, at } }: { arrival: Arrival }) {
  return (
    <div className="flex min-h-16 items-center gap-3 py-2.5">
      <RouteBadge id={routeId} mode={mode} className="min-w-[44px]" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-medium text-bad">
          <Icon name="close" size={16} />
          Cancelled
        </span>
        <s className="block text-mute text-sm">Towards {towards}</s>
      </span>
      <s className="flex-none text-mute tabular-nums">{clock(at)}</s>
    </div>
  );
}

/** It opens the vehicle, or its route when the feed doesn't say which vehicle it is. */
function ArrivalRow({ arrival, now }: { arrival: Arrival; now: number }) {
  const { routeId, mode, towards, at, crowding, lateness, vehicleId } = arrival;
  return (
    <Link
      href={vehicleId ? `/vehicles/${encodeURIComponent(vehicleId)}` : `/routes/${routeId}`}
      className="opens -mx-2 flex min-h-16 items-center gap-3 rounded-xl px-2 py-2.5 text-ink no-underline"
    >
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
      <Arrow className="-ml-1" />
    </Link>
  );
}

/** The next buses and streetcars, by route and direction. */
export function Arrivals({
  arrivals,
  cancelled,
  routes,
  feed,
  now,
}: {
  arrivals: Arrival[];
  cancelled: Arrival[];
  routes: Route[];
  feed: FeedStatus;
  now: number;
}) {
  const groups = groupArrivals(arrivals, 3, cancelled);
  const only = groups.length === 1;
  return (
    <Card className="grid gap-2.5 py-2">
      <h2 className="sr-only">{arrivals.length > 0 ? "Next arrivals" : "Cancelled trips"}</h2>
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
                {arrival.cancelled ? (
                  <CancelledRow arrival={arrival} />
                ) : (
                  <ArrivalRow arrival={arrival} now={now} />
                )}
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
