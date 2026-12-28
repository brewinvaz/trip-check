import type { AlertKind, AlertsAnswer } from "@/lib/types";
import { Card, FeedNote, Status, TextLink, type Tone } from "../ui";
import { alertsHere, type Here } from "./alerts";

const KINDS: Record<AlertKind, { tone: Tone; word: string }> = {
  closure: { tone: "bad", word: "No service" },
  bypass: { tone: "bad", word: "Not stopping" },
  detour: { tone: "slow", word: "Detour" },
  delay: { tone: "slow", word: "Delay" },
  slow_zone: { tone: "mute", word: "Slow zone" },
  access: { tone: "mute", word: "Elevator or escalator" },
  other: { tone: "mute", word: "Notice" },
};
const SHOWN = 3;

/** Active alerts for the routes at a place. */
export function PlaceAlerts({ answer, here }: { answer: AlertsAnswer | null; here: Here }) {
  if (!answer) return null;
  if (answer.feed.state !== "live") return <FeedNote feed={answer.feed} what="alerts" />;
  const alerts = alertsHere(answer.active, here);
  if (alerts.length === 0) return null;
  return (
    <Card className="grid gap-3">
      <h2 className="sr-only">Alerts</h2>
      <ul className="grid list-none gap-3 divide-y divide-line p-0">
        {alerts.slice(0, SHOWN).map((alert) => (
          <li key={alert.id} className="grid justify-items-start gap-1.5 not-first:pt-3">
            <Status tone={KINDS[alert.kind].tone}>{KINDS[alert.kind].word}</Status>
            <span className="min-w-0 break-words">{alert.title}</span>
          </li>
        ))}
      </ul>
      {alerts.length > SHOWN && (
        <TextLink href="/alerts">{alerts.length - SHOWN} more here, see all alerts</TextLink>
      )}
    </Card>
  );
}
