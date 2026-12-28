import type { Commute, CommuteInput, Step } from "@/lib/types";
import { query, transaction } from "./db";
import { notFound, Problem } from "./http";

const MAX_COMMUTES = 20;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

interface Row {
  id: string;
  name: string;
  days: number[];
  starts: string;
  ends: string;
  steps: Step[];
  remind: boolean;
}

const COLUMNS = "id, name, days, starts, ends, steps, remind";

const toCommute = ({ id, name, days, starts, ends, steps, remind }: Row): Commute => ({
  id,
  name,
  days,
  start: starts,
  end: ends,
  steps,
  remind,
});

const values = ({ name, days, start, end, steps, remind }: CommuteInput) => [
  name,
  days,
  start,
  end,
  JSON.stringify(steps),
  remind,
];

/** Every query names the owner, so nobody can reach another person's commute. */
export async function listCommutes(userId: string): Promise<Commute[]> {
  const rows = await query<Row>(
    `select ${COLUMNS} from commutes where user_id = $1 order by created_at`,
    [userId],
  );
  return rows.map(toCommute);
}

export async function findCommute(userId: string, id: string): Promise<Commute | null> {
  if (!UUID.test(id)) return null;
  const rows = await query<Row>(`select ${COLUMNS} from commutes where user_id = $1 and id = $2`, [
    userId,
    id,
  ]);
  return rows[0] ? toCommute(rows[0]) : null;
}

export async function createCommute(userId: string, input: CommuteInput): Promise<Commute> {
  return transaction(async (client) => {
    // One at a time for each person, so that two tabs can't both take the last place.
    await client.query("select 1 from users where id = $1 for update", [userId]);
    const { rows } = await client.query<Row>(
      `insert into commutes (user_id, name, days, starts, ends, steps, remind)
       select $1, $2, $3::int[], $4, $5, $6::jsonb, $7::boolean
       where (select count(*) from commutes where user_id = $1) < ${MAX_COMMUTES}
       returning ${COLUMNS}`,
      [userId, ...values(input)],
    );
    if (rows[0]) return toCommute(rows[0]);
    throw new Problem(
      409,
      "too_many",
      `You can save up to ${MAX_COMMUTES} commutes. Delete one to make room.`,
    );
  });
}

export async function updateCommute(
  userId: string,
  id: string,
  input: CommuteInput,
): Promise<Commute> {
  const rows = UUID.test(id)
    ? await query<Row>(
        `update commutes set name = $3, days = $4, starts = $5, ends = $6, steps = $7,
           remind = $8, updated_at = now()
         where user_id = $1 and id = $2 returning ${COLUMNS}`,
        [userId, id, ...values(input)],
      )
    : [];
  if (!rows[0]) throw notFound("commute");
  return toCommute(rows[0]);
}

/** Only the reminder, so it can change even when a stop of the trip is out of date. */
export async function setRemind(userId: string, id: string, remind: boolean): Promise<Commute> {
  const rows = UUID.test(id)
    ? await query<Row>(
        `update commutes set remind = $3, updated_at = now()
         where user_id = $1 and id = $2 returning ${COLUMNS}`,
        [userId, id, remind],
      )
    : [];
  if (!rows[0]) throw notFound("commute");
  return toCommute(rows[0]);
}

export async function deleteCommute(userId: string, id: string): Promise<void> {
  const rows = UUID.test(id)
    ? await query("delete from commutes where user_id = $1 and id = $2 returning id", [userId, id])
    : [];
  if (rows.length === 0) throw notFound("commute");
}
