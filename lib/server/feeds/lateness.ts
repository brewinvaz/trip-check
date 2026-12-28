import { latenessOf } from "@/lib/feeds/lateness";
import { shared } from "@/lib/server/cache";
import { feedLookup } from "@/lib/server/timetable";
import { getPredictions } from "./predictions";

/** Seconds behind the timetable, by trip. Trips that can't be compared are left out. */
export const getLateness = (): Promise<Map<string, number>> =>
  shared("lateness", 10_000, async () => {
    const [{ predictions }, { due }] = await Promise.all([getPredictions(), feedLookup()]);
    const now = Date.now();
    const found = new Map<string, number>();
    for (const prediction of predictions) {
      const seconds = latenessOf(prediction, due, now);
      if (seconds !== null) found.set(prediction.tripId, seconds);
    }
    return found;
  });
