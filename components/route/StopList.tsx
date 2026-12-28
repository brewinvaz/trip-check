import Link from "next/link";
import { useState } from "react";
import type { Route, RoutePath, Stop, Vehicle } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Card, Crowding, Lateness, RouteBadge, TextButton } from "../ui";
import { streetsOf, vehicleWord } from "./spacing";

const FOLDED = 12;

/** The stops in order, each with the vehicles that are near it. */
export function StopList({
  route,
  path,
  stops,
  vehiclesAt,
}: {
  route: Route;
  path: RoutePath;
  stops: Record<string, Stop>;
  vehiclesAt: Map<string, Vehicle[]>;
}) {
  const [open, setOpen] = useState(false);
  const folds = path.stopIds.length > FOLDED + 3;
  const shown = folds && !open ? path.stopIds.slice(0, FOLDED) : path.stopIds;
  const hidden = path.stopIds
    .slice(shown.length)
    .reduce((sum, id) => sum + (vehiclesAt.get(id)?.length ?? 0), 0);
  let street: string | null = null;
  return (
    <Card>
      <h2 className="font-semibold text-base">Stops towards {path.towards}</h2>
      <ol className="mt-1.5 list-none p-0">
        {shown.map((id, n) => {
          const stop = stops[id];
          if (!stop) return null;
          const parts = streetsOf(stop.name);
          const turned = parts.street !== null && parts.street !== street;
          street = parts.street;
          const branch = (path.minutes[n] ?? 0) + 1 < (path.minutes[n - 1] ?? 0);
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a loop passes the same stop twice
            <li key={`${id}-${n}`} className="opens -mx-2 flex min-h-11 gap-3 rounded-xl px-2">
              <Rail
                mode={route.mode}
                first={n === 0}
                last={n === shown.length - 1 && shown.length === path.stopIds.length}
              />
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
                <Link
                  href={`/stops/${id}`}
                  className="opener flex min-h-11 min-w-0 grow flex-col justify-center text-ink no-underline"
                >
                  {parts.cross}
                  {turned && <span className="text-[13px] text-mute">on {parts.street}</span>}
                  {branch && (
                    <span className="text-[13px] text-mute">
                      Some trips go a different way here
                    </span>
                  )}
                </Link>
                <span className="relative z-10 ml-auto grid justify-items-end gap-1 empty:hidden">
                  {vehiclesAt.get(id)?.map((vehicle) => (
                    <VehicleLink key={vehicle.id} vehicle={vehicle} />
                  ))}
                </span>
              </div>
              <Arrow className="self-center" />
            </li>
          );
        })}
      </ol>
      {folds && (
        <TextButton aria-expanded={open} onClick={() => setOpen(!open)}>
          {open
            ? "Show fewer stops"
            : `Show all ${path.stopIds.length} stops${hidden ? `, with ${hidden} more ${vehicleWord(route.mode, hidden > 1)}` : ""}`}
        </TextButton>
      )}
    </Card>
  );
}

function VehicleLink({ vehicle }: { vehicle: Vehicle }) {
  return (
    <Link
      href={`/vehicles/${vehicle.id}`}
      className="opens my-0.5 flex min-h-11 items-center gap-2 rounded-[14px] border border-line bg-inner px-2 no-underline"
    >
      <span className="sr-only">Vehicle {vehicle.id}</span>
      <Crowding level={vehicle.crowding} />
      <Lateness seconds={vehicle.lateness} />
      <RouteBadge id={vehicle.routeId} mode={vehicle.mode} />
    </Link>
  );
}

export function Rail({
  mode,
  color,
  first,
  last,
}: {
  mode: Route["mode"];
  color?: string;
  first: boolean;
  last: boolean;
}) {
  const fallback = mode === "streetcar" ? "var(--car)" : "var(--bus)";
  const rail = color ?? fallback;
  return (
    <span aria-hidden="true" className="relative w-4 flex-none">
      <i
        className="absolute left-1.5 w-1"
        style={{
          background: rail,
          top: first ? 22 : 0,
          bottom: last ? "auto" : 0,
          height: last ? 22 : undefined,
        }}
      />
      <i
        className="absolute top-[15px] left-px size-3.5 rounded-full border-[3px] bg-[var(--dot-edge)]"
        style={{ borderColor: rail }}
      />
    </span>
  );
}
