import { gapText, joins, metresApart, type Spot } from "@/lib/commutes/gap";
import type { Ride, Step } from "@/lib/types";
import { getRoute, getStations } from "./timetable";

async function spotOf(ride: Ride, id: string): Promise<Spot | null> {
  if (ride.mode === "subway") {
    const station = (await getStations()).find((one) => one.id === id);
    return station ? { id, name: station.name, at: [station.lat, station.lon] } : null;
  }
  const stop = (await getRoute(ride.routeId))?.stops[id];
  if (!stop) return null;
  return { id, name: stop.name, at: [stop.lat, stop.lon], stationId: stop.stationId };
}

/** The first ride that doesn't start where the one before it ended, with nothing to say how to get there. */
export async function findGap(steps: Step[]) {
  for (const [index, step] of steps.entries()) {
    const before = steps[index - 1];
    if (step.kind !== "ride" || before?.kind !== "ride") continue;
    const [end, next] = await Promise.all([spotOf(before, before.toId), spotOf(step, step.fromId)]);
    if (!end || !next || joins(end, next)) continue;
    const metres = end.at && next.at ? metresApart(end.at, next.at) : 0;
    return { index, metres, message: gapText(end, next) };
  }
  return null;
}

/** 80 m a minute, and a quarter more than the straight line. */
const walkFor = (metres: number) => Math.min(60, Math.max(1, Math.round((metres * 1.25) / 80)));

/** Stops across the street can be a little farther apart, so the way back gets a walk where it needs one. */
export async function fillGaps(steps: Step[]): Promise<Step[]> {
  const gap = await findGap(steps);
  if (!gap) return steps;
  const walk: Step = { kind: "walk", minutes: walkFor(gap.metres), place: null };
  return fillGaps(steps.toSpliced(gap.index, 0, walk));
}
