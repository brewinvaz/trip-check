import type { CommuteAnswer, CommuteInput, User } from "@/lib/types";
import { checkCommute } from "./check";
import { findCommute, listCommutes } from "./commute-store";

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

export const wayBack = async (_user: User, _id: string): Promise<CommuteInput | null> => null;
