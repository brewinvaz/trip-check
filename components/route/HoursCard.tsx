import type { Direction, RouteHours } from "@/lib/types";
import { Fold } from "../Arrow";
import { Card, Mark } from "../ui";
import { type DayPart, dayText, hoursText } from "./hours";

/** The first and last trips, how often it runs now, and through the day. */
export function HoursCard({
  hours,
  day,
  direction,
}: {
  hours: RouteHours[] | null;
  day: DayPart[];
  direction: Direction;
}) {
  const text = hoursText(hours, direction);
  if (!text) return null;
  const parts = dayText(day, direction);
  const scheduled = <Mark icon="clock">Scheduled</Mark>;
  return (
    <Card>
      <dl className="flex flex-wrap justify-between gap-x-5 gap-y-2">
        <Fact name="First trip">{text.first}</Fact>
        <Fact name="Last trip">{text.last}</Fact>
        <Fact name="Now every">{text.every}</Fact>
      </dl>
      {parts.length > 0 && (
        <details className="mt-1 -mb-3">
          <summary className="opens -mx-2 flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-2 text-sm [&::-webkit-details-marker]:hidden">
            <span className="font-semibold text-teal">Through the day</span>
            <span className="flex items-center gap-2">
              {scheduled}
              <Fold />
            </span>
          </summary>
          <dl className="grid gap-1.5 pb-3 text-sm">
            {parts.map(({ name, every }) => (
              <div key={name} className="flex justify-between gap-4">
                <dt className="text-mute">{name}</dt>
                <dd className="m-0 font-medium tabular-nums">{every}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {!parts.length && <p className="mt-2">{scheduled}</p>}
    </Card>
  );
}

const Fact = ({ name, children }: { name: string; children: string }) => (
  <div>
    <dt className="text-mute text-sm">{name}</dt>
    <dd className="m-0 font-semibold tabular-nums">{children}</dd>
  </div>
);
