import { api, json, WHILE_DEPLOYED } from "@/lib/server/http";
import { getRoutes } from "@/lib/server/timetable";

export const GET = api(async () => {
  const routes = await getRoutes();
  return json(routes, routes.length ? WHILE_DEPLOYED : undefined);
});
