import { api, json, Problem, readJson } from "@/lib/server/http";
import { devicesOf, send } from "@/lib/server/push";
import { requireUser } from "@/lib/server/session";

export const POST = api(async (request) => {
  const user = await requireUser(request);
  const { endpoint } = await readJson(request);
  const device = (await devicesOf(user.id)).find((one) => one.endpoint === endpoint);
  const sent =
    device &&
    (await send(device, {
      title: "Notifications work",
      body: "This is how you'll hear about a disruption on your commute.",
      path: "/notifications",
      tag: "test",
    }));
  if (!sent)
    throw new Problem(502, "push", "The test didn't go out. Turn notifications off and on again.");
  return json({});
});
