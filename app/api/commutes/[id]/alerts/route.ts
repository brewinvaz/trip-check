import { commuteAlerts } from "@/lib/server/commute-alerts";
import { api, json, notFound } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";

export const GET = api<{ id: string }>(async (request, { params }) => {
  const user = await requireUser(request);
  const answer = await commuteAlerts(user, (await params).id);
  if (!answer) throw notFound("commute");
  return json(answer);
});
