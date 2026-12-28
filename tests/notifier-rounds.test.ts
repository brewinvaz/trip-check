import { beforeEach, describe, expect, test, vi } from "vitest";
import { checkOnce, sendReminders } from "@/lib/server/notifier";
import { MINUTE, toronto } from "@/lib/time";
import type { Alert, Commute, Verdict } from "@/lib/types";

const sent: string[] = [];
vi.mock("@/lib/server/push", () => ({
  sendTo: async (_: string, { title }: { title: string }) => sent.push(title) && 1,
}));
vi.mock("@/lib/server/check", () => ({
  checkCommute: vi.fn(),
  disruptionsFor: async (_: Commute, alerts: Alert[]) =>
    alerts.map((alert) => ({ ...alert, effect: "disrupted", reason: alert.title })),
}));

const closure = (id: string, words: string, ...others: string[]): Alert => ({
  id,
  keys: [id, words, ...others],
  kind: "closure",
  disruption: true,
  mode: "subway",
  routeIds: ["1"],
  stopIds: [],
  stationIds: [],
  direction: null,
  title: "No service",
  description: "",
  startsAt: null,
  endsAt: null,
});
const a = closure("a", "words");
const TOLD = ["Work: disrupted"];
const CLEAR = ["Work: all clear"];

/** Uses real tables, so it runs only with a spare database: DATABASE_URL=... npm test */
describe.skipIf(!process.env.DATABASE_URL)("one round after another", () => {
  let commute: Commute & { userId: string };

  beforeEach(async () => {
    const { query } = await import("@/lib/server/db");
    const email = "rounds@example.com";
    await query("delete from users where email = $1", [email]);
    const [user] = await query<{ id: string }>(
      "insert into users (email) values ($1) returning id",
      [email],
    );
    const userId = user?.id ?? "";
    await query(
      "insert into devices (endpoint, user_id, p256dh, auth) values ('rounds', $1, '', '')",
      [userId],
    );
    const [made] = await query<{ id: string }>(
      `insert into commutes (user_id, name, days, starts, ends, steps)
       values ($1, 'Work', '{1,2,3,4,5,6,7}', '08:00', '09:00', '[]') returning id`,
      [userId],
    );
    commute = {
      id: made?.id ?? "",
      userId,
      name: "Work",
      days: [1, 2, 3, 4, 5, 6, 7],
      start: "08:00",
      end: "09:00",
      steps: [],
      remind: true,
    };
  });

  async function round(time: string, active: Alert[], day = 28, state: "live" | "stale" = "live") {
    sent.length = 0;
    await checkOnce(new Date(`2026-12-${day}T${time}:00-05:00`), async () => ({
      feed: { state, updatedAt: null },
      active,
      upcoming: [],
    }));
    return [...sent];
  }
  const clear = async (from: number) => {
    expect(await round(`08:0${from}`, [])).toEqual([]);
    expect(await round(`08:0${from + 1}`, [])).toEqual([]);
    return round(`08:0${from + 2}`, []);
  };

  test("on, all clear, and on again", async () => {
    expect(await round("08:00", [a])).toEqual(TOLD);
    expect(await round("08:01", [a])).toEqual([]);
    expect(await clear(2)).toEqual(CLEAR);
    expect(await round("08:05", [])).toEqual([]);
    expect(await round("08:15", [a])).toEqual(TOLD);
    expect(await round("08:16", [a])).toEqual([]);
    expect(await clear(7)).toEqual(CLEAR);
  });

  test("the same words on later days, with a new id", async () => {
    expect(await round("08:58", [a])).toEqual(TOLD);
    for (const time of ["09:05", "09:06", "09:07"]) expect(await round(time, [])).toEqual([]);
    expect(await round("08:00", [closure("b", "words")], 29)).toEqual(TOLD);
    expect(await round("08:01", [closure("b", "words")], 29)).toEqual([]);
  });

  test("once while it is on, through short gaps, old alerts and new names", async () => {
    expect(await round("08:00", [a])).toEqual(TOLD);
    const quiet: [Alert[], ("live" | "stale")?][] = [
      [[]],
      [[]],
      [[a]],
      [[]],
      [[], "stale"],
      [[], "stale"],
      [[]],
      [[closure("b", "words")]],
      [[closure("b", "other")]],
      [[closure("c", "other")]],
      [[closure("a", "third", "other")]],
      [[a]],
    ];
    for (const [i, [active, state]] of quiet.entries())
      expect(await round(`08:${10 + i}`, active, 28, state)).toEqual([]);
  });

  test("names left from the last time stay over", async () => {
    expect(await round("08:00", [closure("a", "words", "old")])).toEqual(TOLD);
    expect(await clear(1)).toEqual(CLEAR);
    expect(await round("08:10", [a])).toEqual(TOLD);
    expect(await round("08:11", [])).toEqual([]);
    expect(await round("08:12", [a])).toEqual([]);
    expect(await clear(3)).toEqual(CLEAR);
    expect(await round("08:20", [closure("z", "old")])).toEqual(TOLD);
  });

  test("a reminder still waits when the disruption is one that came back", async () => {
    const { query } = await import("@/lib/server/db");
    const now = new Date();
    const time = (at: number) => {
      const { hour, minute } = toronto(at);
      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    };
    const soon = {
      ...commute,
      start: time(now.getTime() + 9 * MINUTE),
      end: time(now.getTime() + 60 * MINUTE),
    };
    const check = async () =>
      ({
        level: "ok",
        leaveBy: null,
        startsAt: new Date(now.getTime() + 9 * MINUTE).toISOString(),
        rides: [],
      }) as unknown as Verdict;
    expect(await round("08:00", [closure("a", "words", "old")])).toEqual(TOLD);
    await clear(1);
    await query("update told set told_at = now() - interval '1 hour' where user_id = $1", [
      commute.userId,
    ]);
    expect(await round("08:10", [a])).toEqual(TOLD);
    expect(await sendReminders([soon], now, check)).toBe(0);
    await query("update told set told_at = now() - interval '6 minutes' where user_id = $1", [
      commute.userId,
    ]);
    expect(await sendReminders([soon], now, check)).toBe(1);
  });
});
