import { api, json } from "@/lib/server/http";
import { search } from "@/lib/server/timetable";

export const GET = api(async (request) =>
  json(await search(new URL(request.url).searchParams.get("q") ?? "")),
);
