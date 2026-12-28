import { type Way, walkMinutes } from "@/lib/commutes/other-way";
import type { Place } from "@/lib/types";
import { away, type Point } from "./away";
import { timetable } from "./files";

/** How far people walk to and from another route, in metres. */
const NEAR = 500;

/** Where a stop or a station is. */
export const pointOf = ({ kind, id }: Place): Point | null =>
  (kind === "station" ? timetable().stations.get(id) : timetable().stops.get(id)) ?? null;

export const minutesOnFoot = (from: Point, to: Point) => walkMinutes(away(from, to));

/** Every bus and streetcar that goes from near one place to near another, without a change. */
export function directWays(from: Point, to: Point, except: string): Way[] {
  const { routes, paths, stops } = timetable();
  const close = (place: Point, limit: number) =>
    new Map(
      [...stops.values()].flatMap((stop) => {
        const metres = away(place, stop);
        return metres <= limit ? [[stop.id, walkMinutes(metres)] as const] : [];
      }),
    );
  const [starts, ends] = [close(from, NEAR), close(to, NEAR)];

  return [...paths].flatMap(([routeId, ways]) => {
    const route = routes.get(routeId);
    if (!route || route.mode === "subway" || routeId === except) return [];
    const { mode } = route;
    return ways.flatMap(({ directionId, stopIds, minutes, runs }) => {
      // Branches can leave from different stops, so each one has its own best pair.
      const best = new Map<string, Way>();
      for (const run of runs) {
        let least = Number.POSITIVE_INFINITY;
        let way: Way | null = null;
        for (const [i, a] of run.entries()) {
          const start = stops.get(stopIds[a] ?? "");
          const walkBefore = starts.get(start?.id ?? "");
          if (!start || walkBefore === undefined) continue;
          for (const b of run.slice(i + 1)) {
            const end = stops.get(stopIds[b] ?? "");
            const walkAfter = ends.get(end?.id ?? "");
            if (!end || walkAfter === undefined) continue;
            const ride = Math.max(0, (minutes[b] ?? 0) - (minutes[a] ?? 0));
            const total = walkBefore + ride + walkAfter;
            if (total >= least) continue;
            least = total;
            way = {
              routeId,
              mode,
              directionId,
              from: { id: start.id, name: start.name },
              to: { id: end.id, name: end.name },
              walkBefore,
              walkAfter,
            };
          }
        }
        if (way) best.set(`${way.from.id} ${way.to.id}`, way);
      }
      return [...best.values()];
    });
  });
}
