import { rideLabel } from "@/lib/commutes/plan";
import { HEADLINES, type RideState } from "@/lib/commutes/verdict";
import type { Ride, RideReport, Verdict } from "@/lib/types";
import { getStation, getStop } from "./timetable";

type Answer = Omit<Verdict, "startsAt" | "active" | "checkedAt">;

/** A new timetable can drop a route or move a stop. Judging only the other rides would mislead. */
export async function outOfDate(rides: Ride[], states: (RideState | null)[]): Promise<Answer> {
  const reports = rides.map(async (ride, i): Promise<RideReport> => {
    const [fromName, toName] = await Promise.all([nameOf(ride, "fromId"), nameOf(ride, "toId")]);
    const towards = states[i]?.plan.towards ?? "";
    return { step: ride, fromName, toName, towards, minutes: null, next: [], trouble: null };
  });
  const gone = rides.filter((_, i) => !states[i]);
  return {
    level: "unknown",
    headline: HEADLINES.unknown,
    reasons: gone.map(
      (ride) =>
        `${rideLabel(ride)}: This ride isn't in the timetable any more, so edit the commute`,
    ),
    notes: [],
    rides: await Promise.all(reports),
    arrival: null,
    leaveBy: null,
    nextScheduled: null,
    otherWay: null,
  };
}

async function nameOf(ride: Ride, end: "fromId" | "toId"): Promise<string> {
  const place = await (ride.mode === "subway" ? getStation(ride[end]) : getStop(ride[end]));
  return place?.name ?? "A stop that has moved";
}
