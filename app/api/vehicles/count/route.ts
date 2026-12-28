import { getCounts } from "@/lib/server/counts";
import { api, json } from "@/lib/server/http";

export const GET = api(async () => json(await getCounts()));
