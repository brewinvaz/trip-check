import { wayBack } from "@/lib/server/commutes";
import { api, json, notFound } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import type { CommuteInput } from "@/lib/types";

export const GET = api<{ id: string }>(async (request, { params }) => {
  const draft = await wayBack(await requireUser(request), (await params).id);
  if (!draft) throw notFound("commute");
  return json<CommuteInput>(draft);
});
