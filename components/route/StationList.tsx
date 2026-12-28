import Link from "next/link";
import type { Alert, Line } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Card, LineDot, Mark, type Tone } from "../ui";
import type { LineStation } from "./LineScreen";
import type { OurAlerts } from "./RouteAlerts";
import { Rail } from "./StopList";

export function StationList({
  line,
  towards,
  stations,
  alerts,
}: {
  line: Line;
  towards: string;
  stations: LineStation[];
  alerts: OurAlerts;
}) {
  const known = [...(alerts?.disruptions ?? []), ...(alerts?.slowZones ?? [])];
  return (
    <Card>
      <h2 className="font-semibold text-base">Stations towards {towards}</h2>
      <p className="text-mute text-sm">Choose one to see its next trains</p>
      <ol className="mt-1.5 list-none p-0">
        {stations.map(({ id, name, lineIds }, n) => {
          const trouble = troubleAt(id, known);
          return (
            <li key={id} className="opens -mx-2 flex min-h-11 gap-3 rounded-xl px-2">
              <Rail
                mode="subway"
                color={line.color}
                first={n === 0}
                last={n === stations.length - 1}
              />
              <Link
                href={`/stations/${id}`}
                className="opener flex min-h-11 min-w-0 flex-1 items-center gap-2 text-ink no-underline"
              >
                <span className="min-w-0 flex-1">{name}</span>
                {trouble && (
                  <Mark icon="warning" tone={trouble.tone}>
                    {trouble.word}
                  </Mark>
                )}
                {lineIds
                  .filter((other) => other !== line.id)
                  .map((other) => (
                    <LineDot key={other} id={other} size={24} />
                  ))}
                <Arrow />
              </Link>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

const WORDS: Partial<Record<Alert["kind"], { word: string; tone: Tone }>> = {
  closure: { word: "Disrupted", tone: "bad" },
  bypass: { word: "Not stopping", tone: "bad" },
  delay: { word: "Delay", tone: "slow" },
  slow_zone: { word: "Slower", tone: "slow" },
};

/** The worst thing at a station. The alerts come worst first. */
function troubleAt(stationId: string, alerts: Alert[]) {
  const alert = alerts.find((one) => WORDS[one.kind] && one.stationIds.includes(stationId));
  const found = alert && WORDS[alert.kind];
  if (!found) return null;
  return {
    ...found,
    word: alert.direction ? `${found.word}, ${alert.direction.toLowerCase()}` : found.word,
  };
}
