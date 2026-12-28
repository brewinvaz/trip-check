import { getRouteLive } from "@/lib/server/feeds";
import { api, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = api<{ id: string }>(async (_request, { params }) =>
  json(await getRouteLive((await params).id)),
);
