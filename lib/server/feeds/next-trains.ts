import { type Asker, later, type Request, readNextTrains, spend } from "@/lib/feeds/next-trains";
import { DOWN, VEHICLES_FRESH } from "@/lib/feeds/status";
import type { FeedStatus, Platform, Station, TrainTimes } from "@/lib/types";
import { download, report } from "./source";

/** An answer is used again for this long, and up to 90 seconds when there are no requests left. */
const REUSE = 30_000;
/** After a failure, a platform waits, so that it doesn't use up everyone's requests. */
const RETRY = 10_000;

interface Answer {
  minutes: number[];
  at: number;
}

interface Shared {
  requests: Request[];
  answers: Map<string, Answer>;
  failed: Map<string, number>;
  asking: Map<string, Promise<void>>;
}

const store = globalThis as { tripNextTrains?: Shared };
store.tripNextTrains ??= {
  requests: [],
  answers: new Map(),
  failed: new Map(),
  asking: new Map(),
};
const state = store.tripNextTrains;

async function ask(code: string): Promise<void> {
  try {
    const url = `https://ntas.ttc.ca/api/ntas/get-next-train-time/${encodeURIComponent(code)}`;
    const minutes = readNextTrains(await (await download(url)).json());
    state.answers.set(code, { minutes, at: Date.now() });
    state.failed.delete(code);
  } catch (error) {
    state.failed.set(code, Date.now());
    report(`next trains ${code}`, error);
  } finally {
    state.asking.delete(code);
  }
}

/** The next trains at one platform. It asks the service only when it may. */
export async function trainsAt(platform: Platform, asker: Asker): Promise<TrainTimes> {
  const { code } = platform;
  const now = Date.now();
  const age = now - (state.answers.get(code)?.at ?? 0);
  if (age > REUSE && !state.asking.has(code) && now - (state.failed.get(code) ?? 0) > RETRY) {
    const requests = spend(state.requests, asker, now);
    if (requests) {
      state.requests = requests;
      state.asking.set(code, ask(code));
    }
  }
  await state.asking.get(code);
  const answer = state.answers.get(code);
  const old = answer ? Date.now() - answer.at : 0;
  if (!answer || old > VEHICLES_FRESH) return { platform, feed: DOWN, minutes: [] };
  return { platform, feed: liveAt(answer.at), minutes: later(answer.minutes, old) };
}

const liveAt = (at: number): FeedStatus => ({
  state: "live",
  updatedAt: new Date(at).toISOString(),
});

/** One entry for each platform that people can leave from. At the end of a line, trains only arrive. */
export const getTrainTimes = (station: Station): Promise<TrainTimes[]> =>
  Promise.all(
    station.platforms
      .filter(({ towards }) => towards !== station.name)
      .map((platform) => trainsAt(platform, "people")),
  );
