import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { setPriority, tmpdir } from "node:os";
import { join } from "node:path";
import { MINUTE } from "@/lib/time";
import type { AboutFile } from "@/scripts/timetable/about";
import { newest, SUBWAY, SURFACE } from "@/scripts/timetable/download";
import { about, type Loaded, loadFolder, readAbout, replaceTimetable } from "./files";
import { hasStarted, isNewer, isTimeToLook, type Looked, whyNot } from "./refresh-rules";

const AFTER_START = 10_000;
const EVERY = 10 * MINUTE;
const LONGEST = 15 * MINUTE;
/** In megabytes. The app itself needs the rest of a small container. */
const MEMORY = 200;

/** The build gets what it needs to download, and none of the app's secrets. */
const PASSED_ON = ["PATH", "HTTPS_PROXY", "NO_PROXY", "NODE_USE_ENV_PROXY", "NODE_EXTRA_CA_CERTS"];

/** Builds the files in another process, so that its memory goes back when it ends. */
function build(folder: string): Promise<void> {
  const script = join(/* turbopackIgnore: true */ process.cwd(), "scripts/build-timetable.ts");
  const env = Object.fromEntries(PASSED_ON.map((name) => [name, process.env[name]]));
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      [`--max-old-space-size=${MEMORY}`, script, folder],
      { env: { ...env, NODE_ENV: "production" }, timeout: LONGEST },
      (error, _, said) => {
        if (!error) return resolve();
        const reason = said.split("\n").find((line) => /error/i.test(line));
        reject(new Error(reason?.trim() ?? "the build stopped"));
      },
    );
    if (child.pid) setPriority(child.pid, 10);
  });
}

const countsOf = ({ timetable, trips }: Loaded) => ({
  lines: timetable.lines.size,
  stations: timetable.stations.size,
  routes: timetable.routes.size,
  stops: timetable.stops.size,
  trips: trips.size,
});

/** Puts a folder's timetable in use, unless something is wrong with it. */
async function putInUse(folder: string): Promise<void> {
  const next = await loadFolder(folder);
  const problem = whyNot({ counts: countsOf(next), about: next.about }, about(), Date.now());
  if (problem) throw new Error(problem);
  replaceTimetable(next);
  console.log(
    `timetable: now using the one for ${next.about.surface.from} to ${next.about.surface.to}`,
  );
}

const looked: Looked = { at: null, failures: 0 };
/** Built, and starting on a later day. */
let waiting: { folder: string; about: AboutFile } | null = null;

async function startWaiting(): Promise<void> {
  if (!waiting || !hasStarted(waiting.about, Date.now())) return;
  const { folder } = waiting;
  waiting = null;
  try {
    await putInUse(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function look(): Promise<void> {
  const [surface, subway] = await Promise.all([newest(SURFACE), newest(SUBWAY)]);
  const theirs = { surface: surface.changed, subway: subway.changed };
  if (!isNewer(theirs, waiting?.about ?? about())) return;

  const folder = await mkdtemp(join(tmpdir(), "timetable-"));
  let keep = false;
  try {
    await build(folder);
    const next = readAbout(folder);
    if (next && !hasStarted(next, Date.now())) {
      if (waiting) await rm(waiting.folder, { recursive: true, force: true });
      waiting = { folder, about: next };
      keep = true;
      console.log(`timetable: the next one starts on ${next.surface.from}`);
    } else await putInUse(folder);
  } finally {
    if (!keep) await rm(folder, { recursive: true, force: true });
  }
}

let busy = false;

async function check(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    await startWaiting();
    const now = Date.now();
    const due = isTimeToLook(looked, about(), now);
    looked.at = due || looked.at === null ? now : looked.at;
    if (!due) return;
    await look();
    looked.failures = 0;
  } catch (error) {
    looked.failures++;
    console.error(`timetable: kept the old one: ${error instanceof Error ? error.message : error}`);
  } finally {
    busy = false;
  }
}

/** Looks for a newer timetable from time to time, for as long as the server runs. */
export function keepTimetableFresh(): void {
  setTimeout(check, AFTER_START).unref();
  setInterval(check, EVERY).unref();
}
