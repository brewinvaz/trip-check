import { api, json, WHILE_DEPLOYED } from "@/lib/server/http";
import { getNetwork } from "@/lib/server/timetable";

export const GET = api(async () => {
  const network = await getNetwork();
  return json(network, network.routes.length ? WHILE_DEPLOYED : undefined);
});
