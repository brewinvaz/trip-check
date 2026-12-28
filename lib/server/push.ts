import { generateVAPIDKeys, sendNotification, WebPushError } from "web-push";
import { query } from "./db";
import { secret } from "./secrets";
import { canStore } from "./text";

const DEVICES_EACH = 10;
/** Push services ask who is sending, in case something goes wrong. */
const SENDER = "https://github.com/brewinvaz/trip-check";
/** We post to the address a browser gives us, so it has to be a real push service. */
const SERVICES = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
];

export interface Device {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface Message {
  title: string;
  body: string;
  /** The page a tap opens. */
  path: string;
  /** A newer message with the same tag takes the place of the older one. */
  tag: string;
  /** Minutes that it stays true, for a phone that is off. Two hours unless it says so. */
  minutes?: number;
}

/** Made once. New keys would cut off every device that already said yes. */
async function keys(): Promise<{ publicKey: string; privateKey: string }> {
  return JSON.parse(await secret("push-keys", () => JSON.stringify(generateVAPIDKeys())));
}

export const publicKey = async (): Promise<string> => (await keys()).publicKey;

/** What a browser's PushSubscription says, or null when it isn't one. */
export function readDevice(body: Record<string, unknown>): Device | null {
  const { endpoint } = body;
  const { p256dh, auth } = (body.keys ?? {}) as Record<string, unknown>;
  if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string")
    return null;
  const right =
    endpoint.length <= 1000 &&
    [endpoint, p256dh, auth].every(canStore) &&
    isPushService(endpoint) &&
    Buffer.from(p256dh, "base64url").length === 65 &&
    Buffer.from(auth, "base64url").length === 16;
  return right ? { endpoint, p256dh, auth } : null;
}

function isPushService(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false;
  const { protocol, port, hostname } = new URL(endpoint);
  return (
    protocol === "https:" &&
    port === "" &&
    SERVICES.some((name) => hostname === name || hostname.endsWith(`.${name}`))
  );
}

/** A device belongs to whoever turned notifications on last, and to the session they did it in. */
export async function saveDevice(userId: string, session: string | null, device: Device) {
  const { endpoint, p256dh, auth } = device;
  await query(
    `insert into devices (endpoint, user_id, session_hash, p256dh, auth) values ($1, $2, $3, $4, $5)
     on conflict (endpoint) do update set user_id = excluded.user_id,
       session_hash = excluded.session_hash, p256dh = excluded.p256dh, auth = excluded.auth,
       created_at = now()`,
    [endpoint, userId, session, p256dh, auth],
  );
  await query(
    `delete from devices where endpoint in (
       select endpoint from devices where user_id = $1 order by created_at desc offset ${DEVICES_EACH})`,
    [userId],
  );
}

export async function forgetDevice(endpoint: string): Promise<void> {
  if (canStore(endpoint)) await query("delete from devices where endpoint = $1", [endpoint]);
}

export const devicesOf = (userId: string): Promise<Device[]> =>
  query<Device>(
    "select endpoint, p256dh, auth from devices where user_id = $1 order by created_at",
    [userId],
  );

/** True when the push service took it. A device that is gone is forgotten. */
export async function send(device: Device, message: Message): Promise<boolean> {
  const { endpoint, p256dh, auth } = device;
  const { minutes = 120, ...shown } = message;
  try {
    await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(shown), {
      vapidDetails: { subject: SENDER, ...(await keys()) },
      // After that the news is old, so a phone that was off doesn't get it.
      TTL: minutes * 60,
      urgency: "high",
      timeout: 10_000,
    });
    return true;
  } catch (error) {
    const status = error instanceof WebPushError ? error.statusCode : null;
    if (status === 404 || status === 410) await forgetDevice(endpoint);
    else console.error("push:", status ?? (error instanceof Error ? error.message : "failed"));
    return false;
  }
}

/** Sends to every device someone has, and says how many took it. */
export async function sendTo(userId: string, message: Message): Promise<number> {
  const sent = await Promise.all((await devicesOf(userId)).map((device) => send(device, message)));
  return sent.filter(Boolean).length;
}
