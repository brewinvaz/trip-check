import { getVehicle } from "@/lib/server/feeds";
import { api, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = api<{ id: string }>(async (_request, { params }) =>
  json(await getVehicle((await params).id)),
);
