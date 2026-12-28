import type { RideState } from "@/lib/commutes/verdict";
import { minutesUntil } from "@/lib/time";
import type { FeedStatus, Ride } from "@/lib/types";
import { getArrivals, getTrainTimes } from "./feeds";
import { planRide } from "./plans";
import { getStation } from "./timetable";

/** One ride with its live times, or null when the timetable no longer has it. */
export async function liveRide(ride: Ride, now: Date): Promise<RideState | null> {
  const plan = await planRide(ride);
  if (!plan) return null;
  const live = await (plan.ride.mode === "subway" ? trains(plan.ride) : vehicles(plan.ride, now));
  return { plan, feed: live.feed, coming: live.feed.state === "live" ? live.coming : [] };
}

type Live = Pick<RideState, "feed" | "coming">;
const DOWN: FeedStatus = { state: "down", updatedAt: null };

async function trains({ routeId, directionId, fromId }: Ride): Promise<Live> {
  const station = await getStation(fromId);
  // Only the platform they leave from: the service answers for few platforms a minute.
  const platforms = (station?.platforms ?? []).filter(
    (platform) => platform.lineId === routeId && platform.directionId === directionId,
  );
  const [times] = station ? await getTrainTimes({ ...station, platforms }) : [];
  return times ? { feed: times.feed, coming: times.minutes } : { feed: DOWN, coming: [] };
}

async function vehicles({ routeId, directionId, fromId }: Ride, now: Date): Promise<Live> {
  const { feed, arrivals } = await getArrivals(fromId);
  const coming = arrivals
    .filter((one) => one.routeId === routeId)
    // Some don't say which way they go. Leaving them out could hide the only one that is coming.
    .filter((one) => one.directionId === null || one.directionId === directionId)
    .map((one) => minutesUntil(one.at, now.getTime()));
  return { feed, coming };
}
