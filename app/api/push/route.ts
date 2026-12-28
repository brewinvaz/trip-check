import { api, json, Problem, readJson } from "@/lib/server/http";
import { devicesOf, forgetDevice, publicKey, readDevice, saveDevice } from "@/lib/server/push";
import { currentUser, requireUser, sessionHash } from "@/lib/server/session";

export const GET = api(async (request) => {
  const user = await currentUser(request);
  const devices = user ? await devicesOf(user.id) : [];
  return json({ publicKey: await publicKey(), endpoints: devices.map(({ endpoint }) => endpoint) });
});

export const POST = api(async (request) => {
  const user = await requireUser(request);
  const device = readDevice(await readJson(request));
  if (!device)
    throw new Problem(400, "device", "This browser can't get our notifications. Try another one.");
  await saveDevice(user.id, await sessionHash(request), device);
  return json({});
});

/** Needs no account: only the browser itself knows its address, and it can always turn itself off. */
export const DELETE = api(async (request) => {
  const { endpoint } = await readJson(request);
  if (typeof endpoint === "string") await forgetDevice(endpoint);
  return json({});
});
