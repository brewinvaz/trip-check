import { api, json, Problem } from "@/lib/server/http";
import { rideOptions } from "@/lib/server/timetable";

export const GET = api(async (request) => {
  const query = new URL(request.url).searchParams;
  const [kind, id] = [query.get("kind"), query.get("id")];
  if ((kind !== "stop" && kind !== "station") || !id) {
    throw new Problem(400, "place", "Choose a stop or station first.");
  }
  return json(await rideOptions({ kind, id }));
});
