import type { Station, TrainTimes } from "@/lib/types";

/** "St Clair Station", as people say it. */
export const stationName = (name: string) => (/ station$/i.test(name) ? name : `${name} Station`);

/** At the end of a line, one platform only lets people off. Its trains go nowhere, so they aren't listed. */
export const leaving = (trains: TrainTimes[], station: Pick<Station, "name">) =>
  trains.filter(({ platform }) => platform.towards !== station.name);
