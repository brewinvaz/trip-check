import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { routeWord, tripText, withReports } from "@/lib/client/words";
import { lineOf } from "@/lib/lines";
import type { Ride, RideReport, Step } from "@/lib/types";

/** Used until the timetable says how long a ride takes. */
const TYPICAL = 10;
/** Past this many parts, walks have room for their number only. */
const CROWDED = 5;

function rideColours({ mode, routeId }: Ride): CSSProperties {
  const line = mode === "subway" ? lineOf(routeId) : undefined;
  const tone = line?.color ?? (mode === "streetcar" ? "var(--car)" : "var(--bus)");
  return { "--tone": tone, color: line?.textColor ?? "var(--on-route)" } as CSSProperties;
}

/** The trip as one bar. Each part is as wide as it is long, and the ride with the problem is striped. */
export function TripRibbon({ steps, rides }: { steps: Step[]; rides: RideReport[] }) {
  const parts = withReports(steps, rides);
  return (
    <div>
      <p className="sr-only">{tripText(steps, rides)}</p>
      <div aria-hidden="true" className="flex gap-[3px] font-bold text-[13.5px] tabular-nums">
        {parts.map(({ step, report }, n) => {
          const minutes = step.kind === "walk" ? step.minutes : (report?.minutes ?? TYPICAL);
          const struck = report?.trouble === "disrupted";
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a step's place in the trip is what it is
              key={n}
              style={{
                flex: `${Math.max(4, Math.min(minutes, 40))} 1 0`,
                ...(step.kind === "ride" && rideColours(step)),
                ...(struck && { color: "var(--bad)" }),
              }}
              className={`flex h-[38px] min-w-fit items-center justify-center gap-1 whitespace-nowrap rounded-[7px] px-1.5 first:rounded-l-[14px] last:rounded-r-[14px] ${
                step.kind === "walk"
                  ? "border border-line bg-inner text-mute"
                  : struck
                    ? "struck"
                    : "bg-[linear-gradient(180deg,color-mix(in_srgb,var(--tone)_88%,#fff),var(--tone)_45%)] shadow-[inset_0_1px_0_#ffffff59]"
              }`}
            >
              {step.kind === "ride" ? (
                <>
                  {report?.trouble === "slower" && <Icon name="warning" size={13} />}
                  {routeWord(step)}
                </>
              ) : parts.length > CROWDED ? (
                step.minutes
              ) : (
                `${step.minutes} min`
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
