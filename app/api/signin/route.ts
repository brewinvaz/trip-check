import { api, json, Problem, readJson } from "@/lib/server/http";
import { cookieFor, endSession } from "@/lib/server/session";
import { tradeCode } from "@/lib/server/signin";
import { readCode, readEmail } from "@/lib/server/signin-rules";
import type { User } from "@/lib/types";

export const POST = api(async (request) => {
  const body = await readJson(request);
  const email = readEmail(body.email);
  const code = readCode(body.code);
  if (!email) throw new Problem(400, "email", "Enter an email address, such as you@example.com.");
  if (!code) throw new Problem(400, "code", "Enter the six digits from the email.");
  const { user, token } = await tradeCode(email, code);
  await endSession(request);
  return json<User>(user, { headers: { "Set-Cookie": cookieFor(request, token) } });
});
