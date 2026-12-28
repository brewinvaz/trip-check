import { api, json, Problem, readJson } from "@/lib/server/http";
import { requestCode } from "@/lib/server/signin";
import { networkOf, readEmail } from "@/lib/server/signin-rules";

export const POST = api(async (request) => {
  const email = readEmail((await readJson(request)).email);
  if (!email) throw new Problem(400, "email", "Enter an email address, such as you@example.com.");
  await requestCode(email, networkOf(request.headers));
  return json({});
});
