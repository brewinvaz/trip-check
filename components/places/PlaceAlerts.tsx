import type { AlertsAnswer } from "@/lib/types";
import { AlertCard } from "../alerts/AlertCard";
import { ButtonLink, FeedNote } from "../ui";
import { alertsHere, type Here } from "./alerts";

const SHOWN = 3;

/** Active alerts for the routes at a place. */
export function PlaceAlerts({
  answer,
  here,
  page,
  now,
}: {
  answer: AlertsAnswer | null;
  here: Here;
  /** The page they are on, so an alert about this place doesn't open it again. */
  page?: string;
  now: number;
}) {
  if (!answer) return null;
  if (answer.feed.state !== "live") return <FeedNote feed={answer.feed} what="alerts" />;
  const alerts = alertsHere(answer.active, here);
  if (alerts.length === 0) return null;
  return (
    <section aria-label="Alerts" className="grid gap-3">
      {alerts.slice(0, SHOWN).map((alert) => (
        <AlertCard key={alert.id} alert={alert} now={now} here={page} />
      ))}
      {alerts.length > SHOWN && (
        <ButtonLink href="/alerts" kind="quiet">
          {alerts.length - SHOWN} more here. See all alerts
        </ButtonLink>
      )}
    </section>
  );
}
