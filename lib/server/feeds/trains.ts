import { DOWN } from "@/lib/feeds/status";
import { type Named, nameTrains, placesOf, postsAlong } from "@/lib/feeds/train-estimate";
import { layRails, type Rails, spotOnMap } from "@/lib/feeds/train-map";
import { shared } from "@/lib/server/cache";
import { getLines, getStations } from "@/lib/server/timetable";
import type { Direction, Train, TrainsAnswer } from "@/lib/types";
import { answeredAt, answerFor, liveAt } from "./next-trains";
import { report } from "./source";

/**
 * How many platforms are asked on each line, each way. A platform lists about three trains, so the
 * busy lines need more. The map may ask 12 times a minute, so it gets round all 22 in two minutes.
 */
const POSTS: Record<string, number> = { "1": 4, "2": 3, "4": 1, "5": 2, "6": 1 };
const HOUR = 3_600_000;

interface Post {
  code: string;
  lineId: string;
  directionId: Direction;
  place: number;
  rank: number;
}

/** The platforms to ask and the shapes of the lines. These come from the timetable. */
const plan = () =>
  shared("train-posts", HOUR, async () => {
    const [lines, stations] = await Promise.all([getLines(), getStations()]);
    const byId = new Map(stations.map((station) => [station.id, station]));
    const rails = new Map<string, Rails>(lines.map((line) => [line.id, layRails(line, byId)]));
    const posts = lines.flatMap((line) =>
      ([0, 1] as const).flatMap((directionId): Post[] => {
        const end = line.minutes.at(-1) ?? 0;
        const places = directionId ? line.minutes.map((at) => end - at).reverse() : line.minutes;
        const ids = directionId ? [...line.stationIds].reverse() : line.stationIds;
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
    return { rails, posts };
  });

const store = globalThis as { tripTrainNames?: { trains: Named[]; at: number; last: number } };
store.tripTrainNames ??= { trains: [], at: 0, last: 0 };
const names = store.tripTrainNames;

async function estimate(): Promise<TrainsAnswer> {
  const { rails, posts } = await plan();
  // The oldest answers are asked again first, and at the start every line gets one before any gets two.
  const turn = [...posts].sort(
    (a, b) => answeredAt(a.code) - answeredAt(b.code) || a.rank - b.rank,
  );
  const answers = await Promise.all(
    turn.map(async (post) => ({ ...post, answer: await answerFor(post.code, "map") })),
  );
  const heard = answers.flatMap(({ answer, ...post }) => (answer ? [{ ...post, ...answer }] : []));
  if (!heard.length) return { feed: DOWN, trains: [] };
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
  const before = names.trains.map((train) => ({ ...train, place: train.place + moved }));
  names.trains = nameTrains(before, placed, () => `train-${++names.last}`);
  names.at = now;
  const trains = names.trains.flatMap(({ id, lineId, directionId, place }): Train[] => {
    const line = rails.get(lineId);
    return line ? [{ id, lineId, directionId, ...spotOnMap(line, directionId, place) }] : [];
  });
  return { feed: liveAt(Math.max(...heard.map(({ at }) => at))), trains };
}

/** Asks only when it is called, so nothing is asked while nobody has a map open. */
export const getTrains = (): Promise<TrainsAnswer> =>
  shared("trains", 5_000, async () => {
    try {
      return await estimate();
    } catch (error) {
      report("trains", error);
      return { feed: DOWN, trains: [] };
    }
  });
