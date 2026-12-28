import { getStopAnswer } from "@/lib/server/feeds";
import { api, json, notFound } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = api<{ id: string }>(async (_request, { params }) => {
  const answer = await getStopAnswer((await params).id);
  if (!answer) throw notFound("stop");
  return json(answer);
});
