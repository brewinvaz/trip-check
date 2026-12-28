import type { User } from "@/lib/types";
import { query, transaction } from "./db";

/** Everything stored about someone, but for hashes and keys, which mean nothing outside the app. */
export async function exportOf(user: User) {
  const mine = [user.id];
  const [account, commutes, sessions, devices, notifications, reminders, codes] = await Promise.all(
    [
      query(`select email, created_at as "createdAt" from users where id = $1`, mine),
      query(
        `select name, days, starts as start, ends as end, steps, remind, created_at as "createdAt",
         updated_at as "updatedAt" from commutes where user_id = $1 order by created_at`,
        mine,
      ),
      query(
        `select created_at as "createdAt", expires_at as "expiresAt" from sessions
       where user_id = $1 order by created_at`,
        mine,
      ),
      query(
        `select endpoint, created_at as "createdAt" from devices where user_id = $1 order by created_at`,
        mine,
      ),
      query(
        `select title, told_at as "toldAt", cleared_at as "clearedAt" from told
       where user_id = $1 order by told_at`,
        mine,
      ),
      query(
        `select name as commute, day, sent_at as "sentAt" from reminded
       join commutes on id = commute_id where user_id = $1 order by sent_at`,
        mine,
      ),
      query(
        `select created_at as "askedAt", used_at as "usedAt" from signin_codes
       where email = $1 order by created_at`,
        [user.email],
      ),
    ],
  );
  return { account: account[0], commutes, sessions, devices, notifications, reminders, codes };
}

/** Commutes, sessions, devices and notifications go with the account. */
export async function deleteAccount(user: User): Promise<void> {
  await transaction(async (client) => {
    await client.query("delete from users where id = $1", [user.id]);
    await client.query("delete from signin_codes where email = $1", [user.email]);
  });
}
