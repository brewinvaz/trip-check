import type { RideState } from "@/lib/commutes/verdict";
import { exactMinutesUntil } from "@/lib/time";
import type { Arrival, FeedStatus, Ride } from "@/lib/types";
import { getArrivals, getTrainTimes } from "./feeds";
import { planRide } from "./plans";
import { dueAt, getStation, getStop } from "./timetable";

/** One ride with its live times, or null when the timetable no longer has it. */
export async function liveRide(ride: Ride, now: Date): Promise<RideState | null> {
  const plan = await planRide(ride);
  if (!plan) return null;
  const live = await (plan.ride.mode === "subway" ? trains(plan.ride) : vehicles(plan.ride, now));
  const { towards = plan.towards, feed, coming, cancelled } = live;
  const isLive = feed.state === "live";
  return {
    plan: { ...plan, towards },
    feed,
    coming: isLive ? coming : [],
    cancelled: isLive ? cancelled : [],
  };
}

interface Live extends Pick<RideState, "feed" | "coming" | "cancelled"> {
  /** Where the next one goes, which on a route with branches is more than the route can say. */
  towards?: string;
}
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

async function vehicles(ride: Ride, now: Date): Promise<Live> {
  const { feed, arrivals, cancelled } = await getArrivals(ride.fromId);
  const [going, off] = await Promise.all([goingThere(arrivals, ride), goingThere(cancelled, ride)]);
  return {
    feed,
    cancelled: off.map(({ at }) => at),
    coming: going.map(({ at }) => Math.max(0, exactMinutesUntil(at, now.getTime()))),
    towards: going[0]?.towards,
  };
}

async function goingThere(arrivals: Arrival[], ride: Ride): Promise<Arrival[]> {
  const ours = arrivals
    .filter((one) => one.routeId === ride.routeId)
    // Some don't say which way they go. Leaving them out could hide the only one that is coming.
    .filter((one) => one.directionId === null || one.directionId === ride.directionId);
  const goesThere = await Promise.all(ours.map((one) => reaches(one, ride)));
  return ours.filter((_, i) => goesThere[i]);
}

/** Where a route has branches, some vehicles turn off before the stop where this ride ends. */
async function reaches({ tripId, at }: Arrival, { fromId, toId }: Ride): Promise<boolean> {
  const near = new Date(at);
  // The timetable doesn't know every trip. One that it can't place may well go there.
  if (!(await dueAt(tripId, fromId, near))) return true;
  const stationId = (await getStop(toId))?.stationId;
  const station = stationId ? await getStation(stationId) : null;
  // Another branch can use another bay of the same station.
  const ends = [toId, ...(station?.stopIds ?? [])];
  return (await Promise.all(ends.map((id) => dueAt(tripId, id, near)))).some((due) => due !== null);
}
