import { api, json, Problem, readJson } from "@/lib/server/http";
import { nearby } from "@/lib/server/timetable";

/** A POST, so that where someone is never ends up in an address or a log. */
export const POST = api(async (request) => {
  const { lat, lon } = await readJson(request);
  if (typeof lat !== "number" || typeof lon !== "number") {
    throw new Problem(400, "location", "We didn't get a location. Try again.");
  }
  return json(await nearby(lat, lon));
});
