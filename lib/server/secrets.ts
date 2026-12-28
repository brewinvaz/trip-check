import { query } from "./db";

const known = new Map<string, Promise<string>>();

/** A key the app makes for itself on first use. Every copy of the app ends up with the same one. */
export function secret(name: string, make: () => string): Promise<string> {
  let value = known.get(name);
  if (!value) {
    value = load(name, make).catch((error) => {
      known.delete(name);
      throw error;
    });
    known.set(name, value);
  }
  return value;
}

async function load(name: string, make: () => string): Promise<string> {
  await query("insert into secrets (name, value) values ($1, $2) on conflict (name) do nothing", [
    name,
    make(),
  ]);
  const [row] = await query<{ value: string }>("select value from secrets where name = $1", [name]);
  if (!row) throw new Error(`The ${name} key was not saved`);
  return row.value;
}
