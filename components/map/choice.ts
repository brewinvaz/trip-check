import { lineOf } from "@/lib/lines";
import type {
  RouteAnswer,
  StationAnswer,
  StopAnswer,
  TrainDetail,
  VehicleDetail,
} from "@/lib/types";
import type { Focus } from "./focus";

export const CHOICES = ["vehicle", "train", "route", "stop", "station", "dock", "road"] as const;

/** What the address says is chosen, as in /map?vehicle=4501. */
export interface Choice {
  kind: (typeof CHOICES)[number];
  id: string;
}

export function choiceIn(read: (key: string) => string | null | undefined): Choice | null {
  for (const kind of CHOICES) {
    const id = read(kind);
    if (id) return { kind, id: id.slice(0, 80) };
  }
  return null;
}

/** The answer the server drew the page with. */
export type FirstAnswer =
  | { kind: "vehicle"; id: string; answer?: VehicleDetail | null }
  | { kind: "train"; id: string; answer?: TrainDetail | null }
  | { kind: "route"; id: string; answer?: RouteAnswer | null }
  | { kind: "stop"; id: string; answer?: StopAnswer | null }
  | { kind: "station"; id: string; answer?: StationAnswer | null }
  | { kind: "dock" | "road"; id: string };

export function focusOn(choice: Choice | null): Focus | null {
  if (!choice) return null;
  const { kind, id } = choice;
  if (kind === "vehicle") return { vehicleId: id };
  if (kind === "train") return { trainId: id };
  if (kind === "stop") return { stopId: id };
  if (kind === "station") return { stationId: id };
  if (kind === "dock") return { dockId: id };
  if (kind === "road") return { roadId: id };
  return { routes: [{ id, mode: lineOf(id) ? "subway" : undefined }] };
}
