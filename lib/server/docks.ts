import type { Dock } from "@/lib/types";
import { away } from "./timetable/away";

const REACH = 300;
const MOST = 3;

/** Up to three docks within 300 m of a place, the closest first. */
export const docksNear = (docks: Dock[], at: { lat: number; lon: number }): Dock[] =>
  docks
    .map((dock) => ({ ...dock, metres: Math.round(away(at, dock)) }))
    .filter(({ metres }) => metres <= REACH)
    .sort((a, b) => a.metres - b.metres)
    .slice(0, MOST);
