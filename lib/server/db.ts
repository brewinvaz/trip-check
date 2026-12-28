import pg from "pg";
import { SCHEMA } from "./schema";

const state = globalThis as { tripPool?: pg.Pool; tripReady?: Promise<void> };

function pool(): pg.Pool {
  if (!state.tripPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    state.tripPool = new pg.Pool({ connectionString, max: 8, connectionTimeoutMillis: 5_000 });
    state.tripPool.on("error", (error) => console.error("database", error.message));
  }
  return state.tripPool;
}

/** Makes the tables once. The lock keeps two copies of the app from doing it at the same time. */
function ready(): Promise<void> {
  state.tripReady ??= (async () => {
    const client = await pool().connect();
    try {
      await client.query("begin");
      await client.query("select pg_advisory_xact_lock(7151)");
      await client.query(SCHEMA);
      await client.query("commit");
    } catch (error) {
      await client.query("rollback").catch(() => {});
      state.tripReady = undefined;
      throw error;
    } finally {
      client.release();
    }
  })();
  return state.tripReady;
}

export async function query<T extends pg.QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  await ready();
  return (await pool().query<T>(text, values)).rows;
}

/** Everything inside happens, or none of it does. */
export async function transaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  await ready();
  const client = await pool().connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
