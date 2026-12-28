import { api } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { exportOf } from "@/lib/server/session-data";

export const GET = api(async (request) => {
  const data = await exportOf(await requireUser(request));
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="trip-check.json"',
    },
  });
});
