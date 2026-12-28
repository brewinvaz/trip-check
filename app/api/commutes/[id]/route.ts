import { readCommute } from "@/lib/server/commute-input";
import { deleteCommute, updateCommute } from "@/lib/server/commute-store";
import { commuteAnswer } from "@/lib/server/commutes";
import { api, json, notFound, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import type { Commute, CommuteAnswer } from "@/lib/types";

type Params = { id: string };

export const GET = api<Params>(async (request, { params }) => {
  const user = await requireUser(request);
  const answer = await commuteAnswer(user, (await params).id);
  if (!answer) throw notFound("commute");
  return json<CommuteAnswer>(answer);
});

export const PUT = api<Params>(async (request, { params }) => {
  const user = await requireUser(request);
  const input = await readCommute(await readJson(request));
  return json<Commute>(await updateCommute(user.id, (await params).id, input));
});

export const DELETE = api<Params>(async (request, { params }) => {
  const user = await requireUser(request);
  await deleteCommute(user.id, (await params).id);
  return json({});
});
