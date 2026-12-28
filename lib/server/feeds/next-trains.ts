import {
  type Asker,
  later,
  type Request,
  readNextTrains,
  serviceStatus,
  spend,
} from "@/lib/feeds/next-trains";
import { statusAt, VEHICLES_FRESH } from "@/lib/feeds/status";
import type { FeedStatus, Platform, Station, TrainTimes } from "@/lib/types";
import { download, report } from "./source";

/** How long an answer is used again, and how old it may be when there are no requests left. */
const REUSE = { people: 30_000, map: 60_000 };
const OLDEST = { people: VEHICLES_FRESH, map: 150_000 };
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

/** When a platform last answered, or 0. */
export const answeredAt = (code: string): number => state.answers.get(code)?.at ?? 0;

/** What the service said about a platform lately. It is asked again only when it may be. */
export async function answerFor(code: string, asker: Asker): Promise<Answer | null> {
  const now = Date.now();
  const failed = state.failed.get(code) ?? 0;
  if (now - answeredAt(code) > REUSE[asker] && !state.asking.has(code) && now - failed > RETRY) {
    const requests = spend(state.requests, asker, now);
    if (requests) {
      state.requests = requests;
      state.asking.set(code, ask(code));
    }
  }
  await state.asking.get(code);
  const answer = state.answers.get(code);
  return answer && Date.now() - answer.at <= OLDEST[asker] ? answer : null;
}

async function trainsAt(platform: Platform): Promise<TrainTimes> {
  const answer = await answerFor(platform.code, "people");
  const now = Date.now();
  const feed = statusAt(answeredAt(platform.code), VEHICLES_FRESH, now);
  return { platform, feed, minutes: answer ? later(answer.minutes, now - answer.at) : [] };
}

export const liveAt = (at: number): FeedStatus => ({
  state: "live",
  updatedAt: new Date(at).toISOString(),
});

/** Told from what riders asked for. It never asks for anything itself. */
export function getNextTrainStatus(): FeedStatus {
  const answered = Math.max(0, ...[...state.answers.values()].map(({ at }) => at));
  const failed = Math.max(0, ...state.failed.values());
  return serviceStatus(answered, failed, VEHICLES_FRESH, Date.now());
}

/** One entry for each platform that people can leave from. At the end of a line, trains only arrive. */
export const getTrainTimes = (station: Station): Promise<TrainTimes[]> =>
  Promise.all(station.platforms.filter(({ towards }) => towards !== station.name).map(trainsAt));
