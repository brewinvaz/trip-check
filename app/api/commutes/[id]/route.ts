import { readCommute } from "@/lib/server/commute-input";
import { deleteCommute, setRemind, updateCommute } from "@/lib/server/commute-store";
import { commuteAnswer } from "@/lib/server/commutes";
import { api, json, notFound, Problem, readJson } from "@/lib/server/http";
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

/** Turns the reminder on or off, and changes nothing else. */
export const PATCH = api<Params>(async (request, { params }) => {
  const user = await requireUser(request);
  const { remind } = await readJson(request);
  if (typeof remind !== "boolean") throw new Problem(400, "remind", "Choose on or off.");
  return json<Commute>(await setRemind(user.id, (await params).id, remind));
});

export const DELETE = api<Params>(async (request, { params }) => {
  const user = await requireUser(request);
  await deleteCommute(user.id, (await params).id);
  return json({});
});
