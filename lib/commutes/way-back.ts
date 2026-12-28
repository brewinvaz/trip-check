import { minutesOf } from "@/lib/time";
import type { CommuteInput, Ride, RouteAnswer, Step, Stop } from "@/lib/types";

/** People cross the street for the way back, but they don't walk far. */
const NEAR_METRES = 250;
const DAY = 24 * 60;
const WORKDAY = 9 * 60;

function metres(a: Stop, b: Stop): number {
  const north = (a.lat - b.lat) * 111_200;
  const east = (a.lon - b.lon) * 111_200 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(north, east);
}

/**
 * The same ride the other way. What has no match is "", to be chosen by hand. `route` isn't needed
 * for the subway.
 */
export function rideBack(ride: Ride, route: RouteAnswer | null): Ride {
  const directionId = ride.directionId === 0 ? 1 : 0;
  const back = { ...ride, directionId } satisfies Ride;
  if (ride.mode === "subway") return { ...back, fromId: ride.toId, toId: ride.fromId };
  const stopIds = route?.paths.find((path) => path.directionId === directionId)?.stopIds ?? [];
  const nearest = (id: string, among: string[]) => {
    const old = route?.stops[id];
    const [best] = among
      .flatMap((one) => {
        const stop = route?.stops[one];
        return old && stop ? { id: one, away: metres(old, stop) } : [];
      })
      .filter(({ away }) => away <= NEAR_METRES)
      .sort((a, b) => a.away - b.away);
    return best?.id ?? "";
  };
  const fromId = nearest(ride.toId, stopIds);
  // It has to come after the stop where they get on.
  const toId = nearest(ride.fromId, stopIds.slice(stopIds.indexOf(fromId) + 1));
  return { ...back, fromId, toId };
}

/**
 * Every part the other way round. The first and last walks keep their place, which is now at the
 * other end of the trip. One between two rides named where the next ride left from, so it doesn't.
 */
export function stepsBack(steps: Step[], routes: Map<string, RouteAnswer | null>): Step[] {
  return steps
    .map((step, i): Step => {
      if (step.kind === "ride") return rideBack(step, routes.get(step.routeId) ?? null);
      return i === 0 || i === steps.length - 1 ? step : { ...step, place: null };
    })
    .reverse();
}

type Times = Pick<CommuteInput, "name" | "days" | "start" | "end">;

/** A first guess: 8 to 9 comes back 5 to 6. A trip later in the day comes back as soon as it ends. */
export function timesBack({ days, start, end }: Times): Times {
  const from = minutesOf(start);
  const length = (minutesOf(end) - from + DAY) % DAY;
  const morning = from >= 4 * 60 && from < 11 * 60;
  const leaves = morning ? from + WORKDAY : from + length;
  // Someone who arrives after midnight starts back on the next day.
  const nextDay = leaves >= DAY;
  return {
    name: morning ? "Way home" : "Way back",
    days: nextDay ? days.map((day) => (day % 7) + 1).sort() : days,
    start: clockOf(leaves),
    end: clockOf(leaves + length),
  };
}

const clockOf = (minutes: number) => {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${two(Math.floor((minutes % DAY) / 60))}:${two(minutes % 60)}`;
};
