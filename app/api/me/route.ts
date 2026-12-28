import { api, json } from "@/lib/server/http";
import { cookieFor, currentUser, requireUser } from "@/lib/server/session";
import { deleteAccount } from "@/lib/server/session-data";

export const GET = api(async (request) => json({ user: await currentUser(request) }));

export const DELETE = api(async (request) => {
  await deleteAccount(await requireUser(request));
  return json({}, { headers: { "Set-Cookie": cookieFor(request, null) } });
});
