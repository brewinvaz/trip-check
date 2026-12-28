import { docksNear } from "@/lib/server/docks";
import { getDocks } from "@/lib/server/feeds";
import { api, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Every dock, or only the few close to `lat` and `lon`. */
export const GET = api(async (request) => {
  const answer = await getDocks();
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));
  if (!lat || !lon) return json(answer);
  return json({ ...answer, docks: docksNear(answer.docks, { lat, lon }) });
});
