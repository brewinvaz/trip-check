import { randomInt } from "node:crypto";
import type { User } from "@/lib/types";
import { query, transaction } from "./db";
import { Problem } from "./http";
import { sendCode } from "./mail";
import { keyedHash, startSession } from "./session";
import { CODE_MINUTES, MAX_TRIES, type Wait, waitBefore } from "./signin-rules";

/** Emails a new code. Only the newest one works. The answer is the same whether or not they have an account. */
export async function requestCode(email: string, network: string): Promise<void> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const id = await saveCode(email, code, await keyedHash("network", network));
  if (await sendCode(email, code)) return;
  // Nothing arrived, so they can ask again at once. It still counts for the network.
  await query("update signin_codes set email = '', expires_at = now() where id = $1", [id]);
  throw new Problem(502, "mail", "We couldn't send the email. Try again in a moment.");
}

async function saveCode(email: string, code: string, network: string): Promise<string> {
  const hash = await keyedHash("code", `${email}\n${code}`);
  const saved = await transaction(async (client) => {
    // In turn, so requests that arrive together can't all pass the limits.
    await client.query("select pg_advisory_xact_lock(7152)");
    await client.query("delete from signin_codes where created_at < now() - interval '1 hour'");
    await client.query("delete from sessions where expires_at < now()");
    const { rows } = await client.query<{ age: number; same: boolean; near: boolean }>(
      `select extract(epoch from clock_timestamp() - created_at)::float8 as age,
         email = $1 as same, network_hash = $2 as near
       from signin_codes where email = $1 or network_hash = $2`,
      [email, network],
    );
    const ages = (which: "same" | "near") => rows.filter((row) => row[which]).map(({ age }) => age);
    const wait = waitBefore(ages("same"), ages("near"));
    if (wait) return wait;
    const made = await client.query<{ id: string }>(
      `insert into signin_codes (email, code_hash, network_hash, created_at, expires_at)
       values ($1, $2, $3, clock_timestamp(), clock_timestamp() + make_interval(mins => $4)) returning id`,
      [email, hash, network, CODE_MINUTES],
    );
    return made.rows[0]?.id;
  });
  if (!saved) throw new Error("The code was not saved");
  if (typeof saved === "string") return saved;
  throw tooFast(saved);
}

function tooFast({ code, seconds }: Wait): Problem {
  const minutes = Math.ceil(seconds / 60);
  return new Problem(
    429,
    code,
    code === "too_soon"
      ? `You can ask for another code in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`
      : `Too many codes were asked for. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
    seconds,
  );
}

interface CodeRow {
  id: string;
  code_hash: string;
  tries: number;
  used: boolean;
  expired: boolean;
}

/** Trades a code for a session. The first time, this also makes the account. */
export async function tradeCode(
  email: string,
  code: string,
): Promise<{ user: User; token: string }> {
  const hash = await keyedHash("code", `${email}\n${code}`);
  const result = await transaction(async (client) => {
    // The lock makes guesses that arrive together wait for each other, so there are never more than five.
    const { rows } = await client.query<CodeRow>(
      `select id, code_hash, tries, used_at is not null as used, expires_at <= clock_timestamp() as expired
       from signin_codes where email = $1 order by created_at desc limit 1 for update`,
      [email],
    );
    const problem = refuse(rows[0], hash);
    // Returned, not thrown: an error here would undo the count.
    if (problem) {
      await client.query("update signin_codes set tries = tries + 1 where id = $1", [rows[0]?.id]);
      return problem;
    }
    await client.query("update signin_codes set used_at = now() where id = $1", [rows[0]?.id]);
    const users = await client.query<User>(
      `insert into users (email) values ($1)
       on conflict (email) do update set email = excluded.email returning id, email`,
      [email],
    );
    const user = users.rows[0];
    if (!user) throw new Error("The account was not saved");
    return { user, token: await startSession(client, user.id) };
  });
  if (result instanceof Problem) throw result;
  return result;
}

function refuse(row: CodeRow | undefined, hash: string): Problem | null {
  if (!row || row.expired)
    return new Problem(400, "expired", "That code has expired. Send another code.");
  if (row.used) return new Problem(400, "used", "That code was already used. Send another code.");
  if (row.tries >= MAX_TRIES)
    return new Problem(400, "tries", "That was too many tries. Send another code.");
  if (row.code_hash === hash) return null;
  const left = MAX_TRIES - row.tries - 1;
  return left > 0
    ? new Problem(
        400,
        "wrong",
        `That isn't the code we sent. You have ${left} more ${left === 1 ? "try" : "tries"}.`,
      )
    : new Problem(400, "tries", "That was too many tries. Send another code.");
}
