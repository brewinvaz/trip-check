import { api, json, notFound, WHILE_DEPLOYED } from "@/lib/server/http";
import { getRoute } from "@/lib/server/timetable";

export const GET = api<{ id: string }>(async (_, { params }) => {
  const route = await getRoute((await params).id);
  if (!route) throw notFound("route");
  return json(route, WHILE_DEPLOYED);
});
