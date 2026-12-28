import { stepsBack, timesBack } from "@/lib/commutes/way-back";
import type { CommuteAnswer, CommuteInput, User } from "@/lib/types";
import { checkCommute } from "./check";
import { findCommute, listCommutes } from "./commute-store";
import { fillGaps } from "./gaps";
import { getRoute } from "./timetable";

/** Everything someone has saved, with its verdict. The trip that is on now, or on soonest, is first. */
export async function commuteAnswers(user: User): Promise<CommuteAnswer[]> {
  const now = new Date();
  const commutes = await listCommutes(user.id);
  const answers = await Promise.all(
    commutes.map(async (commute) => ({ commute, verdict: await checkCommute(commute, now) })),
  );
  return answers.sort((a, b) => a.verdict.startsAt.localeCompare(b.verdict.startsAt));
}

/** Null when it doesn't exist, or belongs to someone else. */
export async function commuteAnswer(user: User, id: string): Promise<CommuteAnswer | null> {
  const commute = await findCommute(user.id, id);
  return commute && { commute, verdict: await checkCommute(commute) };
}

/** A draft of the way back, to look over and save. Null when there is no such commute. */
export async function wayBack(user: User, id: string): Promise<CommuteInput | null> {
  const commute = await findCommute(user.id, id);
  if (!commute) return null;
  const routeIds = commute.steps.flatMap((step) => (step.kind === "ride" ? step.routeId : []));
  const routes = await Promise.all(
    routeIds.map(async (routeId) => [routeId, await getRoute(routeId)] as const),
  );
  const steps = await fillGaps(stepsBack(commute.steps, new Map(routes)));
  return { ...timesBack(commute), steps, remind: false };
}
