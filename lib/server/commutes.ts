import type { CommuteAnswer, CommuteInput, User } from "@/lib/types";

export const commuteAnswers = async (_user: User): Promise<CommuteAnswer[]> => [];
export const commuteAnswer = async (_user: User, _id: string): Promise<CommuteAnswer | null> =>
  null;
export const wayBack = async (_user: User, _id: string): Promise<CommuteInput | null> => null;
