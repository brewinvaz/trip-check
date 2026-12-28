import type { Dock } from "./types";

const REACH = 300;
const MOST = 3;
const DEGREE = 111_195;

/** Up to three docks within 300 m, the closest first. The straight line is close enough at this size. */
export function docksNear(docks: Dock[], lat: number, lon: number): Dock[] {
  const squeeze = Math.cos((lat * Math.PI) / 180);
  return docks
    .map((dock) => ({
      ...dock,
      metres: Math.round(Math.hypot(dock.lat - lat, (dock.lon - lon) * squeeze) * DEGREE),
    }))
    .filter(({ metres }) => metres <= REACH)
    .sort((a, b) => a.metres - b.metres)
    .slice(0, MOST);
}

/** How full of bikes a dock is, from 0 to 1. */
export const bikeShare = ({ bikes, docks }: Pick<Dock, "bikes" | "docks">) =>
  bikes + docks > 0 ? bikes / (bikes + docks) : 0;
