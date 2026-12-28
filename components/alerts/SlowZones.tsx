import type { Alert } from "@/lib/types";
import { Fold } from "../Arrow";
import { AlertCard } from "./AlertCard";

/** Slow zones last for weeks and there are many, so they fold into one card. */
export function SlowZones({
  alerts,
  now,
  names,
  here,
}: {
  alerts: Alert[];
  now: number;
  names?: Record<string, string>;
  here?: string;
}) {
  if (!alerts.length) return null;
  return (
    <details className="group">
      <summary className="glass opens flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span>
          <b className="block font-semibold">
            {alerts.length === 1 ? "1 slow zone" : `${alerts.length} slow zones`}
          </b>
          <span className="text-mute text-sm">Trains go slower here, but they run</span>
        </span>
        <span className="flex items-center gap-1 font-semibold text-sm text-teal">
          <span className="group-open:hidden">Show</span>
          <span className="hidden group-open:inline">Hide</span>
          <Fold />
        </span>
      </summary>
      <div className="mt-3 grid gap-3">
        {alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} now={now} names={names} here={here} />
        ))}
      </div>
    </details>
  );
}
