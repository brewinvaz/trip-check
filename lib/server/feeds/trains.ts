import { DOWN } from "@/lib/feeds/status";
import {
  type Named,
  nameTrains,
  placesOf,
  postsAlong,
  stationsAhead,
} from "@/lib/feeds/train-estimate";
import { layRails, type Rails, spotOnMap } from "@/lib/feeds/train-map";
import { shared } from "@/lib/server/cache";
import { getLines, getStations } from "@/lib/server/timetable";
import type { Direction, FeedStatus, Line, Train, TrainDetail, TrainsAnswer } from "@/lib/types";
import { answeredAt, answerFor, liveAt } from "./next-trains";
import { report } from "./source";

/**
 * How many platforms are asked on each line, each way. A platform lists about three trains, so the
 * busy lines need more. The map may ask 12 times a minute, so it gets round all 22 in two minutes.
 */
const POSTS: Record<string, number> = { "1": 4, "2": 3, "4": 1, "5": 2, "6": 1 };
const HOUR = 3_600_000;
/** A train that no platform mentions for a moment keeps its id for this long. */
const REMEMBER = 2 * 60_000;
const NEXT_STATIONS = 12;

interface Post {
  code: string;
  lineId: string;
  directionId: Direction;
  place: number;
  rank: number;
}

/** The stations of a line in the direction of travel, and the minutes from the first one to each. */
function inOrder(line: Pick<Line, "minutes" | "stationIds">, directionId: Direction) {
  const end = line.minutes.at(-1) ?? 0;
  return directionId
    ? {
        ids: [...line.stationIds].reverse(),
        places: line.minutes.map((minute) => end - minute).reverse(),
      }
    : { ids: line.stationIds, places: line.minutes };
}

/** The platforms to ask and the shapes of the lines. These come from the timetable. */
const plan = () =>
  shared("train-posts", HOUR, async () => {
    const [lines, stations] = await Promise.all([getLines(), getStations()]);
    const byId = new Map(stations.map((station) => [station.id, station]));
    const rails = new Map<string, Rails>(lines.map((line) => [line.id, layRails(line, byId)]));
    const posts = lines.flatMap((line) =>
      ([0, 1] as const).flatMap((directionId): Post[] => {
        const { ids, places } = inOrder(line, directionId);
        return postsAlong(places, POSTS[line.id] ?? 1).flatMap((n, rank) => {
          const platform = byId
            .get(ids[n] ?? "")
            ?.platforms.find((one) => one.lineId === line.id && one.directionId === directionId);
          const place = places[n] ?? 0;
          return platform
            ? [{ code: platform.code, lineId: line.id, directionId, place, rank }]
            : [];
        });
      }),
    );
    return { rails, posts, byId, lines: new Map(lines.map((line) => [line.id, line])) };
  });

interface Names {
  /** With when each one was last seen. */
  trains: (Named & { seen: number })[];
  at: number;
  last: number;
  /** Starts every id, so that an address from before a restart never opens another train. */
  run: string;
}

const store = globalThis as { tripTrains?: Names };
store.tripTrains ??= { trains: [], at: 0, last: 0, run: Date.now().toString(36) };
const names = store.tripTrains;

interface Estimate {
  feed: FeedStatus;
  /** Where each train was at `at`. */
  trains: Named[];
  at: number;
}

async function estimate(): Promise<Estimate> {
  const { rails, posts } = await plan();
  // The oldest answers are asked again first, and at the start every line gets one before any gets two.
  const turn = [...posts].sort(
    (a, b) => answeredAt(a.code) - answeredAt(b.code) || a.rank - b.rank,
  );
  const answers = await Promise.all(
    turn.map(async (post) => ({ ...post, answer: await answerFor(post.code, "map") })),
  );
  const heard = answers.flatMap(({ answer, ...post }) => (answer ? [{ ...post, ...answer }] : []));
  if (!heard.length) return { feed: DOWN, trains: [], at: 0 };
  const now = Date.now();
  const moved = (now - names.at) / 60_000;
  const placed = [...rails.keys()].flatMap((lineId) =>
    ([0, 1] as const).flatMap((directionId) =>
      placesOf(
        heard.filter((post) => post.lineId === lineId && post.directionId === directionId),
        now,
      ).map((place) => ({ lineId, directionId, place })),
    ),
  );
  const before = names.trains
    .filter(({ seen }) => now - seen < REMEMBER)
    .map((train) => ({ ...train, place: train.place + moved }));
  const trains = nameTrains(before, placed, () => `${names.run}-${++names.last}`);
  const here = new Set(trains.map(({ id }) => id));
  names.trains = [
    ...trains.map((train) => ({ ...train, seen: now })),
    ...before.filter(({ id }) => !here.has(id)),
  ];
  names.at = now;
  return { feed: liveAt(Math.max(...heard.map(({ at }) => at))), trains, at: now };
}

/** Asks only when it is called, so nothing is asked while nobody has a map open. */
const load = (): Promise<Estimate> =>
  shared("trains", 5_000, async () => {
    try {
      return await estimate();
    } catch (error) {
      report("trains", error);
      return { feed: DOWN, trains: [], at: 0 };
    }
  });

type Plan = Awaited<ReturnType<typeof plan>>;

function ahead({ lines, byId }: Plan, { lineId, directionId, place }: Named) {
  const line = lines.get(lineId);
  if (!line) return [];
  const { ids, places } = inOrder(line, directionId);
  return stationsAhead(place, ids, places).map(({ id, wait }) => ({
    stationId: id,
    name: byId.get(id)?.name ?? "",
    wait,
  }));
}

function onMap(planned: Plan, train: Named): Train[] {
  const { id, lineId, directionId, place } = train;
  const rails = planned.rails.get(lineId);
  if (!rails) return [];
  const nextStation = ahead(planned, train)[0]?.name ?? null;
  return [{ id, lineId, directionId, ...spotOnMap(rails, directionId, place), nextStation }];
}

export async function getTrains(): Promise<TrainsAnswer> {
  const { feed, trains } = await load();
  if (!trains.length) return { feed, trains: [] };
  const planned = await plan();
  return { feed, trains: trains.flatMap((train) => onMap(planned, train)) };
}

/** One train and its next stations, from the same estimate as the map. Null when it isn't there now. */
export async function getTrain(id: string): Promise<TrainDetail> {
  const { feed, trains, at } = await load();
  const found = trains.find((train) => train.id === id);
  if (!found) return { feed, train: null, towards: null, next: [] };
  const planned = await plan();
  const [train = null] = onMap(planned, found);
  const towards = planned.lines.get(found.lineId)?.towards[found.directionId] ?? null;
  const next = ahead(planned, found)
    .slice(0, NEXT_STATIONS)
    .map(({ wait, ...station }) => ({
      ...station,
      at: new Date(at + wait * 60_000).toISOString(),
    }));
  return { feed, train, towards, next };
}
