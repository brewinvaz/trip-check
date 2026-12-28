import { api, json } from "@/lib/server/http";
import { cookieFor, endSession } from "@/lib/server/session";

export const POST = api(async (request) => {
  await endSession(request);
  return json({}, { headers: { "Set-Cookie": cookieFor(request, null) } });
});
