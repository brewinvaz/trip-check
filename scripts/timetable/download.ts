import { createReadStream, createWriteStream } from "node:fs";
import { type FileHandle, open } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createInflateRaw } from "node:zlib";

const CATALOGUE = "https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/package_show?id=";

/** The live bus and streetcar feeds use the trip and stop ids of this one. */
export const SURFACE = "surface-routes-and-schedules-for-bustime";
/** Has the subway too. */
export const SUBWAY = "ttc-routes-and-schedules";

async function retry<T>(what: string, work: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      if (attempt === 5) throw new Error(`${what} failed ${attempt} times`, { cause: error });
      console.warn(`${what} failed, trying again: ${error}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

async function get(url: string): Promise<Response> {
  const answer = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(300_000) });
  if (!answer.ok) throw new Error(`HTTP ${answer.status} from ${new URL(url).host}`);
  return answer;
}

interface Resource {
  url: string;
  format: string;
  last_modified: string | null;
}

export interface Published {
  url: string;
  /** When the TTC last changed it. */
  changed: string;
}

/** The newest zip of an Open Data package. */
export async function newest(name: string): Promise<Published> {
  const { result } = (await (await get(CATALOGUE + name)).json()) as {
    result: { resources: Resource[] };
  };
  const [first] = result.resources
    .filter(({ format }) => format.toUpperCase() === "ZIP")
    .map(({ url, last_modified }) => ({ url, changed: last_modified ?? "" }))
    .sort((a, b) => b.changed.localeCompare(a.changed));
  if (!first) throw new Error(`${name} has no zip file`);
  return first;
}

/** Downloads to `file`, because the zips are too large to keep in memory on a small server. */
export async function download(name: string, file: string): Promise<{ zip: Zip; changed: string }> {
  const { url, changed } = await retry(`Finding ${name}`, () => newest(name));
  await retry(`Downloading ${name}`, async () => {
    const { body } = await get(url);
    if (!body) throw new Error("It is empty");
    await pipeline(Readable.fromWeb(body as never), createWriteStream(file));
  });
  return { zip: await Zip.open(file), changed };
}

const END = 0x06054b50;
const ENTRY = 0x02014b50;

interface Entry {
  at: number;
  size: number;
  packed: boolean;
}

async function listEntries(handle: FileHandle, file: string): Promise<Map<string, Entry>> {
  const { size } = await handle.stat();
  const part = async (at: number, length: number) => {
    const bytes = Buffer.alloc(length);
    await handle.read(bytes, 0, length, at);
    return bytes;
  };
  const tailSize = Math.min(size, 66_000);
  const tail = await part(size - tailSize, tailSize);
  let end = tail.length - 22;
  while (end >= 0 && tail.readUInt32LE(end) !== END) end--;
  if (end < 0) throw new Error(`${file} isn't a zip file`);

  const list = await part(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12));
  const entries = new Map<string, Entry>();
  let at = 0;
  for (let left = tail.readUInt16LE(end + 10); left > 0; left--) {
    if (list.readUInt32LE(at) !== ENTRY) throw new Error(`${file} has a broken list of files`);
    const nameEnd = at + 46 + list.readUInt16LE(at + 28);
    const start = list.readUInt32LE(at + 42);
    const header = await part(start, 30);
    entries.set(list.toString("utf8", at + 46, nameEnd), {
      packed: list.readUInt16LE(at + 10) !== 0,
      size: list.readUInt32LE(at + 20),
      at: start + 30 + header.readUInt16LE(26) + header.readUInt16LE(28),
    });
    at = nameEnd + list.readUInt16LE(at + 30) + list.readUInt16LE(at + 32);
  }
  return entries;
}

/** Reads files out of a zip, so that a small image doesn't need an unzip program. */
export class Zip {
  readonly #file: string;
  readonly #entries: Map<string, Entry>;

  private constructor(file: string, entries: Map<string, Entry>) {
    this.#file = file;
    this.#entries = entries;
  }

  static async open(file: string): Promise<Zip> {
    const handle = await open(file);
    try {
      return new Zip(file, await listEntries(handle, file));
    } finally {
      await handle.close();
    }
  }

  async *#chunks(name: string): AsyncGenerator<Buffer> {
    const entry = this.#entries.get(name);
    if (!entry) throw new Error(`${this.#file} has no ${name}`);
    const { at: start, size, packed } = entry;
    const bytes = createReadStream(this.#file, { start, end: start + size - 1 });
    if (!packed) {
      yield* bytes;
      return;
    }
    const inflate = createInflateRaw({ chunkSize: 1 << 18 });
    bytes.on("error", (error) => inflate.destroy(error));
    for await (const chunk of bytes.pipe(inflate)) yield chunk as Buffer;
  }

  /** The lines of a file, header first, in batches: one file is over 500 MB. */
  async *lines(name: string): AsyncGenerator<string[]> {
    const decoder = new TextDecoder();
    let rest = "";
    for await (const chunk of this.#chunks(name)) {
      const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
      rest = lines.pop() ?? "";
      yield lines.map((line) => (line.endsWith("\r") ? line.slice(0, -1) : line));
    }
    if (rest) yield [rest];
  }

  /** The rows of a file that pass `keep`, with only the columns that are named. */
  async rows<Column extends string>(
    name: string,
    columns: readonly Column[],
    keep: (row: Record<Column, string>) => boolean = () => true,
  ): Promise<Record<Column, string>[]> {
    let places: number[] | null = null;
    const found: Record<Column, string>[] = [];
    for await (const lines of this.lines(name)) {
      for (const line of lines) {
        const values = fields(line);
        if (!places) {
          places = columns.map((column) => values.indexOf(column));
          continue;
        }
        const at = places;
        const row = Object.fromEntries(
          columns.map((column, i) => [column, own(values[at[i] ?? -1]?.trim() ?? "")]),
        ) as Record<Column, string>;
        if (line && keep(row)) found.push(row);
      }
    }
    return found;
  }
}

/** Many trips share a sign or a shape. One copy each, or every trip keeps the text around its own. */
const texts = new Map<string, string>();
function own(text: string): string {
  const known = texts.get(text);
  if (known !== undefined) return known;
  if (text.length < 13) return text;
  const copy = Buffer.from(text).toString();
  texts.set(copy, copy);
  return copy;
}

/** One line of a CSV file, where a quoted field can hold commas. */
export function fields(line: string): string[] {
  if (!line.includes('"')) return line.split(",");
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
    ([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain ?? "",
  );
}
