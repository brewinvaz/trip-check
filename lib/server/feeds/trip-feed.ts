import { VEHICLES_FRESH } from "@/lib/feeds/status";
import { shared } from "@/lib/server/cache";
import { realtime } from "./source";

/** The predictions as they come. Several answers are made from them, and they are fetched once. */
export const getTripFeed = () =>
  shared("trip-feed", 10_000, () => realtime("trips", VEHICLES_FRESH));
