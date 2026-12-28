import { getStationAnswer } from "@/lib/server/feeds";
import { api, json, notFound } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = api<{ id: string }>(async (_request, { params }) => {
  const answer = await getStationAnswer((await params).id);
  if (!answer) throw notFound("station");
  return json(answer);
});
