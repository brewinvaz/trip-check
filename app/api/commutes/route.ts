import { readCommute } from "@/lib/server/commute-input";
import { createCommute } from "@/lib/server/commute-store";
import { commuteAnswers } from "@/lib/server/commutes";
import { api, json, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import type { Commute, CommuteAnswer } from "@/lib/types";

export const GET = api(async (request) =>
  json<CommuteAnswer[]>(await commuteAnswers(await requireUser(request))),
);

export const POST = api(async (request) => {
  const user = await requireUser(request);
  const input = await readCommute(await readJson(request));
  return json<Commute>(await createCommute(user.id, input), { status: 201 });
});
