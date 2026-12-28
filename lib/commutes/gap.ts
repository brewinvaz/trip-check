/** Where a ride starts or ends. */
export interface Spot {
  id: string;
  name: string;
  /** Latitude and longitude. */
  at?: [number, number];
  /** The station that a stop is at. */
  stationId?: string | null;
}

/** People cross a street or a station between two rides. Farther than this needs a walk of its own. */
export const JOIN_METRES = 500;

export function metresApart([lat, lon]: [number, number], [lat2, lon2]: [number, number]): number {
  const east = (lon - lon2) * Math.cos((lat * Math.PI) / 180);
  return Math.hypot(lat - lat2, east) * 111_200;
}

/** Whether a ride that starts at `next` can follow one that ends at `end`. Yes when we can't tell. */
export function joins(end: Spot, next: Spot): boolean {
  const stationOf = ({ id, stationId }: Spot) => stationId ?? id;
  if (stationOf(end) === stationOf(next) || !end.at || !next.at) return true;
  return metresApart(end.at, next.at) <= JOIN_METRES;
}

export const gapText = (end: Spot, next: Spot) =>
  `This ride starts at ${next.name}, but the one before ends at ${end.name}. Change one of them, or add a walk.`;
