import type { Dock } from "@/lib/types";

/** How full of bikes a dock is, from 0 to 1. */
export const bikeShare = ({ bikes, docks }: Pick<Dock, "bikes" | "docks">) =>
  bikes + docks > 0 ? bikes / (bikes + docks) : 0;
