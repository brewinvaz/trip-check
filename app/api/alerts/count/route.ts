import { getAlertCount } from "@/lib/server/counts";
import { api, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = api(async () => json(await getAlertCount()));
