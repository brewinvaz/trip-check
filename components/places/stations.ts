import type { Platform, Station, TrainTimes } from "@/lib/types";

/** "St Clair Station", as people say it. */
export const stationName = (name: string) => (/ station$/i.test(name) ? name : `${name} Station`);

/** At the end of a line, one platform only lets people off. Its trains go nowhere, so they aren't listed. */
export const isLeaving = (platform: Platform, station: Pick<Station, "name">) =>
  platform.towards !== station.name;

export const leaving = (trains: TrainTimes[], station: Pick<Station, "name">) =>
  trains.filter(({ platform }) => isLeaving(platform, station));
