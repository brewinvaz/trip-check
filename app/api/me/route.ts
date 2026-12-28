import { api, json } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";

export const GET = api(async (request) => json({ user: await currentUser(request) }));
