import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type pg from "pg";
import type { User } from "@/lib/types";
import { query } from "./db";
import { Problem } from "./http";
import { secret } from "./secrets";

const NAME = "trip_session";
const DAYS = 90;

/** What the tables hold in place of codes, sessions and networks. `kind` keeps them from mixing. */
export async function keyedHash(kind: "code" | "session" | "network", text: string) {
  const key = await secret("hash-key", () => randomBytes(32).toString("hex"));
  return createHmac("sha256", key).update(`${kind}\n${text}`).digest("hex");
}

/** The session token in a request's cookies, or null. */
export function tokenIn(request: Request): string | null {
  for (const pair of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, value = ""] = pair.trim().split("=");
    if (name === NAME && /^[\w-]{43}$/.test(value)) return value;
  }
  return null;
}

/** The row this request's session has in the table. */
export async function sessionHash(request: Request): Promise<string | null> {
  const token = tokenIn(request);
  return token && keyedHash("session", token);
}

async function userWith(token: string | null): Promise<User | null> {
  if (!token) return null;
  const [user] = await query<User>(
    `select users.id, users.email from sessions join users on users.id = sessions.user_id
     where sessions.token_hash = $1 and sessions.expires_at > now()`,
    [await keyedHash("session", token)],
  );
  return user ?? null;
}

/** Who is signed in, or null. */
export const currentUser = (request: Request): Promise<User | null> => userWith(tokenIn(request));

/** The same, for a page the server is drawing. */
export async function pageUser(): Promise<User | null> {
  return userWith((await cookies()).get(NAME)?.value ?? null);
}

/** The same, for things that need an account. */
export async function requireUser(request: Request): Promise<User> {
  const user = await currentUser(request);
  if (!user) throw new Problem(401, "signed_out", "Sign in to do that.");
  return user;
}

/** Starts a session in the caller's transaction, and returns its token. */
export async function startSession(client: pg.PoolClient, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await client.query(
    `insert into sessions (token_hash, user_id, expires_at)
     values ($1, $2, now() + make_interval(days => $3))`,
    [await keyedHash("session", token), userId, DAYS],
  );
  return token;
}

/** Ends it on the server too, so a copied cookie stops working. */
export async function endSession(request: Request): Promise<void> {
  const hash = await sessionHash(request);
  if (hash) await query("delete from sessions where token_hash = $1", [hash]);
}

/** The Set-Cookie value. Without a token it takes the cookie away. */
export function cookieFor(request: Request, token: string | null): string {
  // Safari drops Secure cookies on plain http, and a developer's own computer has no https.
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(request.headers.get("host") ?? "");
  const age = token ? DAYS * 86_400 : 0;
  return `${NAME}=${token ?? ""}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${local ? "" : "; Secure"}`;
}
