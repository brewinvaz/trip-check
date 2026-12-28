import { isIPv4, isIPv6 } from "node:net";
import { canStore } from "./text";

export const CODE_MINUTES = 10;
export const MAX_TRIES = 5;
export const BETWEEN_SENDS = 30;
export const SENDS_FOR_ADDRESS = 6;
/** High, because everyone in an office or a school can share one. */
export const SENDS_FOR_NETWORK = 100;
const HOUR = 3600;

const EMAIL =
  /^[^\s@<>"(),:;[\]\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/;

/** One way to write each address, or null when it can't be one. */
export function readEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && canStore(email) && EMAIL.test(email) ? email : null;
}

/** Six digits, also when they come as "123 456". */
export function readCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/[\s-]/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/**
 * The network a request came from. Railway sets X-Real-IP to the visitor's address. Without it, use the
 * end of X-Forwarded-For, which the closest proxy adds. People can send anything before that.
 */
export function networkOf(headers: Headers): string {
  const visitor = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",").at(-1);
  const ip = (visitor?.trim() ?? "").replace(/^::ffff:(?=\d+\.)/i, "");
  if (isIPv4(ip)) return ip;
  if (!isIPv6(ip)) return "unknown";
  // One home gets a whole /64 of IPv6 addresses, so the first half names it.
  const [before = "", after = ""] = ip.split("::");
  const groups = before.split(":").filter(Boolean);
  const tail = after.split(":").filter(Boolean);
  while (groups.length + tail.length < 8) groups.push("0");
  return [...groups, ...tail]
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(":");
}

export interface Wait {
  code: "too_soon" | "too_many";
  seconds: number;
}

/** How long to wait before another code can go out, from how many seconds ago the last ones did. */
export function waitBefore(address: number[], network: number[]): Wait | null {
  const full = Math.max(
    untilRoom(address, SENDS_FOR_ADDRESS),
    untilRoom(network, SENDS_FOR_NETWORK),
  );
  if (full > 0) return { code: "too_many", seconds: full };
  const soon = Math.ceil(BETWEEN_SENDS - Math.min(...address, BETWEEN_SENDS));
  return soon > 0 ? { code: "too_soon", seconds: soon } : null;
}

function untilRoom(ages: number[], limit: number): number {
  const recent = ages.filter((age) => age < HOUR).sort((a, b) => a - b);
  const oldest = recent[limit - 1];
  return oldest === undefined ? 0 : Math.ceil(HOUR - oldest);
}
