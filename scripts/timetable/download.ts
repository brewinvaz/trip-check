import { readFile } from "node:fs/promises";
import { createInflateRaw } from "node:zlib";

const CATALOGUE = "https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/package_show?id=";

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
  const answer = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!answer.ok) throw new Error(`HTTP ${answer.status} from ${new URL(url).host}`);
  return answer;
}

interface Resource {
  url: string;
  format: string;
  last_modified: string | null;
}

/** The newest zip of an Open Data package. `file` reads one from disk instead. */
export async function openTimetable(name: string, file?: string): Promise<Zip> {
  if (file) return new Zip(await readFile(file));
  const url = await retry(`Finding ${name}`, async () => {
    const { result } = (await (await get(CATALOGUE + name)).json()) as {
      result: { resources: Resource[] };
    };
    const [newest] = result.resources
      .filter(({ format }) => format.toUpperCase() === "ZIP")
      .sort((a, b) => (b.last_modified ?? "").localeCompare(a.last_modified ?? ""));
    if (!newest) throw new Error("It has no zip file");
    return newest.url;
  });
  return retry(
    `Downloading ${name}`,
    async () => new Zip(Buffer.from(await (await get(url)).arrayBuffer())),
  );
}

const END = 0x06054b50;
const ENTRY = 0x02014b50;

/** Reads files out of a zip, so that a small image doesn't need an unzip program. */
export class Zip {
  readonly #bytes: Buffer;
  readonly #entries = new Map<string, { at: number; size: number; packed: boolean }>();

  constructor(bytes: Buffer) {
    this.#bytes = bytes;
    let end = bytes.length - 22;
    while (end >= 0 && bytes.readUInt32LE(end) !== END) end--;
    if (end < 0) throw new Error("That isn't a zip file");
    let at = bytes.readUInt32LE(end + 16);
    for (let left = bytes.readUInt16LE(end + 10); left > 0; left--) {
      if (bytes.readUInt32LE(at) !== ENTRY) throw new Error("The zip's list of files is broken");
      const nameEnd = at + 46 + bytes.readUInt16LE(at + 28);
      this.#entries.set(bytes.toString("utf8", at + 46, nameEnd), {
        packed: bytes.readUInt16LE(at + 10) !== 0,
        size: bytes.readUInt32LE(at + 20),
        at: bytes.readUInt32LE(at + 42),
      });
      at = nameEnd + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
    }
  }

  async *#chunks(name: string): AsyncGenerator<Buffer> {
    const entry = this.#entries.get(name);
    if (!entry) throw new Error(`The zip has no ${name}`);
    const names = this.#bytes.readUInt16LE(entry.at + 26) + this.#bytes.readUInt16LE(entry.at + 28);
    const start = entry.at + 30 + names;
    const body = this.#bytes.subarray(start, start + entry.size);
    if (!entry.packed) {
      yield body;
      return;
    }
    const inflate = createInflateRaw({ chunkSize: 1 << 18 });
    inflate.end(body);
    for await (const chunk of inflate) yield chunk as Buffer;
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

  /** A small file as rows. */
  async rows(name: string): Promise<Record<string, string>[]> {
    const lines = (await Array.fromAsync(this.lines(name))).flat();
    const names = fields(lines[0] ?? "");
    return lines
      .slice(1)
      .filter(Boolean)
      .map((line) => {
        const values = fields(line);
        return Object.fromEntries(names.map((key, i) => [key, values[i]?.trim() ?? ""]));
      });
  }
}

/** One line of a CSV file, where a quoted field can hold commas. */
export function fields(line: string): string[] {
  if (!line.includes('"')) return line.split(",");
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
    ([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain ?? "",
  );
}
