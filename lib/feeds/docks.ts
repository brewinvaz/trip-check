import type { Dock } from "@/lib/types";

export interface DockPlace {
  station_id?: string;
  name?: string;
  lat?: number;
  lon?: number;
}

export interface DockCount {
  station_id?: string;
  status?: string;
  num_bikes_available?: number;
  num_docks_available?: number;
  is_renting?: number;
  is_returning?: number;
}

/** Docks in service. One that isn't lending has no bikes for anyone, whatever it counts. */
export function readDocks(places: DockPlace[], counts: DockCount[]): Dock[] {
  const byId = new Map(places.map((place) => [place.station_id, place]));
  return counts.flatMap((count): Dock[] => {
    const { station_id: id, status } = count;
    const place = byId.get(id);
    if (!id || status !== "IN_SERVICE" || !place?.name || !place.lat || !place.lon) return [];
    return [
      {
        id,
        name: place.name.replace(/\s+/g, " ").trim(),
        lat: Number(place.lat.toFixed(5)),
        lon: Number(place.lon.toFixed(5)),
        bikes: count.is_renting === 0 ? 0 : (count.num_bikes_available ?? 0),
        docks: count.is_returning === 0 ? 0 : (count.num_docks_available ?? 0),
      },
    ];
  });
}
