import { api, json, notFound } from "@/lib/server/http";
import { routeHours } from "@/lib/server/timetable";

export const GET = api<{ id: string }>(async (_, { params }) => {
  const hours = await routeHours((await params).id, new Date());
  if (!hours.length) throw notFound("route");
  return json(hours);
});
