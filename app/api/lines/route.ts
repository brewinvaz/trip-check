import { getLineStatuses } from "@/lib/server/feeds";
import { api, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = api(async () => json(await getLineStatuses()));
