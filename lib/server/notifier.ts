import { isWatched } from "@/lib/commutes/window";
import { MINUTE } from "@/lib/time";
import type { Alert, Commute } from "@/lib/types";
import { checkCommute, disruptionsFor } from "./check";
import { query, transaction } from "./db";
import { getAlerts } from "./feeds";
import {
  clearMessage,
  disruptionMessage,
  endings,
  type Hit,
  hasTime,
  isTimeToGo,
  newHits,
  reminderMessage,
  type Told,
  tripDay,
  wantsReminder,
} from "./notifier-rules";
import { sendTo } from "./push";

type Owned = Commute & { userId: string };

/** Commutes of people who have a device to tell. */
const watchedCommutes = () =>
  query<Owned>(
    `select id, user_id as "userId", name, days, starts as start, ends as end, steps, remind
     from commutes
     where user_id in (select user_id from devices) order by created_at`,
  );

const everyoneTold = () =>
  query<Told>(
    `select user_id as "userId", alert_id as "alertId", commute_id as "commuteId", title,
       array_agg(alert_key) as keys, max(missed) as missed, cleared_at is not null as over
     from told group by user_id, alert_id, commute_id, title, cleared_at`,
  );

/** False when they know about it already. A name from something that is over starts again. */
async function remember(told: Omit<Told, "missed" | "over">): Promise<boolean> {
  const added = await query(
    `insert into told (user_id, alert_key, alert_id, commute_id, title)
     select $1, key, $3, $4, $5 from unnest($2::text[]) as key
     on conflict (user_id, alert_key) do update set alert_id = excluded.alert_id,
       commute_id = excluded.commute_id, title = excluded.title, told_at = now(), missed = 0,
       cleared_at = null
     where told.cleared_at is not null returning alert_key`,
    [told.userId, [...new Set(told.keys)], told.alertId, told.commuteId, told.title],
  );
  return added.length > 0;
}

const namesOf = (alert: Alert) => [alert.id, ...alert.keys];

/** An alert can change its name while it is on. Knowing them all keeps people from being told again. */
async function learnNames(told: Told[], alerts: Alert[]): Promise<void> {
  for (const one of told) {
    const same = alerts.find((alert) => namesOf(alert).some((name) => one.keys.includes(name)));
    if (same && namesOf(same).some((name) => !one.keys.includes(name)))
      await remember({ ...one, keys: namesOf(same) });
  }
}

/** Tells people what is over. Written down before it is sent, so a crash can't make it happen twice. */
async function sendClears(told: Told[], alerts: Alert[], commutes: Owned[], now: Date) {
  const byId = new Map(commutes.map((commute) => [commute.id, commute]));
  const isOn = (id: string) => {
    const commute = byId.get(id);
    return commute !== undefined && isWatched(commute, now);
  };
  let sent = 0;
  for (const { told: one, next, missed } of endings(told, alerts, isOn)) {
    if (next === "wait" && missed === one.missed) continue;
    await query(
      `update told set missed = $3, cleared_at = case when $4 then now() end
       where user_id = $1 and alert_id = $2 and cleared_at is null`,
      [one.userId, one.alertId, missed, next !== "wait"],
    );
    const commute = byId.get(one.commuteId);
    if (next === "tell" && commute)
      sent += await sendTo(one.userId, clearMessage(one, commute.name));
  }
  return sent;
}

async function sendDisruptions(told: Told[], alerts: Alert[], commutes: Owned[], now: Date) {
  const hits: Hit[] = [];
  for (const commute of commutes.filter((one) => isWatched(one, now)))
    for (const alert of await disruptionsFor(commute, alerts, now))
      hits.push({ userId: commute.userId, commute, alert });
  let sent = 0;
  for (const hit of newHits(hits, told)) {
    const { userId, commute, alert } = hit;
    const message = disruptionMessage(hit);
    const ids = { userId, alertId: alert.id, commuteId: commute.id };
    if (await remember({ ...ids, title: message.body, keys: namesOf(alert) }))
      sent += await sendTo(userId, message);
  }
  return sent;
}

/** Someone who just heard about a disruption has enough to read, so the reminder comes after it. */
const QUIET = 5 * MINUTE;

const justTold = async (now: Date) =>
  (
    await query<{ userId: string }>(
      `select user_id as "userId" from told
       group by user_id, alert_id, cleared_at having min(told_at) > $1`,
      [new Date(now.getTime() - QUIET)],
    )
  ).map(({ userId }) => userId);

/** When each commute last had time left. A restart forgets it, and then nobody is told to leave now. */
const hadTime = new Map<string, number>();
const LATELY = 15 * MINUTE;

/** "Leave by 7:42", once for each trip. Written down before it is sent, like the others. */
export async function sendReminders(commutes: Owned[], now: Date, check = checkCommute) {
  const asked = commutes.filter((one) => wantsReminder(one, [], now));
  if (asked.length === 0) return 0;
  const [done, busy] = await Promise.all([
    query<{ id: string; day: string }>(
      "select commute_id as id, day from reminded where commute_id = any($1::uuid[])",
      [asked.map(({ id }) => id)],
    ),
    justTold(now),
  ]);
  let sent = 0;
  for (const commute of asked) {
    const days = done.filter(({ id }) => id === commute.id).map(({ day }) => day);
    if (!wantsReminder(commute, days, now) || busy.includes(commute.userId)) continue;
    const verdict = await check(commute, now);
    const lately = now.getTime() - (hadTime.get(commute.id) ?? 0) <= LATELY;
    if (hasTime(verdict, now)) hadTime.set(commute.id, now.getTime());
    if (!isTimeToGo(verdict, now, lately)) continue;
    hadTime.delete(commute.id);
    const added = await query(
      `insert into reminded (commute_id, day) values ($1, $2)
       on conflict do nothing returning day`,
      [commute.id, tripDay(commute, now)],
    );
    if (added.length) sent += await sendTo(commute.userId, reminderMessage(commute, verdict, now));
  }
  return sent;
}

/** One round. Old or missing alerts say nothing about what is on or over, so they change nothing. */
export async function checkOnce(now = new Date(), load = getAlerts): Promise<number> {
  const { feed, active } = await load();
  if (feed.state !== "live") return 0;
  const [commutes, told] = await Promise.all([watchedCommutes(), everyoneTold()]);
  const open = told.filter(({ over }) => !over);
  await learnNames(open, active);
  const cleared = await sendClears(open, active, commutes, now);
  const disrupted = await sendDisruptions(told, active, commutes, now);
  return cleared + disrupted + (await sendReminders(commutes, now));
}

/** The lock lets one copy of the app do the round while the others skip it. */
async function round(): Promise<void> {
  await transaction(async (client) => {
    const { rows } = await client.query<{ mine: boolean }>(
      "select pg_try_advisory_xact_lock(7153) as mine",
    );
    if (!rows[0]?.mine) return;
    // A device goes with its session, so nobody is told after 90 days without signing in again.
    await client.query("delete from sessions where expires_at < now()");
    await client.query("delete from told where cleared_at < now() - interval '30 days'");
    await client.query("delete from reminded where sent_at < now() - interval '30 days'");
    const sent = await checkOnce();
    if (sent) console.log(`notifications sent: ${sent}`);
  });
}

const state = globalThis as { tripNotifier?: boolean };

/** Once a minute while the server runs. The next round is planned when one ends, so they never overlap. */
export function startNotifier(): void {
  if (state.tripNotifier) return;
  state.tripNotifier = true;
  const loop = async () => {
    try {
      await round();
    } catch (error) {
      console.error("notifier", error instanceof Error ? error.message : error);
    }
    setTimeout(loop, MINUTE);
  };
  setTimeout(loop, 5_000);
}
