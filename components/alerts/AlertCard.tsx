import Link from "next/link";
import { lineOf } from "@/lib/lines";
import type { Alert, Mode } from "@/lib/types";
import { LineDot, RouteBadge, Status } from "../ui";
import { ALERT_KINDS, moreOf, whenOf, whereOf } from "./words";

const SHOWN = 4;

/** `names` are station names by id. With them, the card says which stations it covers. */
export function AlertCard({
  alert,
  now,
  names = {},
}: {
  alert: Alert;
  now: number;
  names?: Record<string, string>;
}) {
  const { word, tone } = ALERT_KINDS[alert.kind];
  const where = whereOf(alert, names);
  const more = moreOf(alert);
  const when = whenOf(alert, now);
  return (
    <article className="glass grid gap-1.5 px-4 pt-2 pb-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <AlertRoutes alert={alert} />
        <Status tone={tone}>{word}</Status>
      </div>
      <h3 className="font-medium">{alert.title}</h3>
      {more && <p className="whitespace-pre-line text-sm">{more}</p>}
      {(where || when) && (
        <p className="text-mute text-sm">{[where, when].filter(Boolean).join(". ")}</p>
      )}
    </article>
  );
}

function AlertRoutes({ alert }: { alert: Alert }) {
  const { routeIds, mode } = alert;
  if (!routeIds.length) return <span className="font-semibold text-sm">All of the TTC</span>;
  const [only] = routeIds;
  const line = routeIds.length === 1 && only && mode === "subway" ? lineOf(only) : undefined;
  if (line)
    return (
      <Link
        href={`/routes/${line.id}`}
        className="inline-flex min-h-11 min-w-0 items-center gap-2.5 font-semibold text-ink no-underline"
      >
        <LineDot id={line.id} size={30} />
        <span className="truncate">{line.name}</span>
      </Link>
    );
  return (
    <span className="flex min-w-0 flex-wrap items-center">
      {routeIds.slice(0, SHOWN).map((id) => (
        <Link
          key={id}
          href={`/routes/${id}`}
          className="-ml-1 grid min-h-11 min-w-11 place-items-center first:ml-0 first:justify-items-start"
        >
          <RouteBadge id={id} mode={modeOf(id, mode)} />
        </Link>
      ))}
      {routeIds.length > SHOWN && (
        <span className="ml-1 text-mute text-sm">and {routeIds.length - SHOWN} more</span>
      )}
    </span>
  );
}

/** A subway alert can name the buses that stand in for the trains. */
function modeOf(id: string, mode: Mode | null): Mode {
  if (mode === "bus" || mode === "streetcar") return mode;
  return lineOf(id) ? "subway" : "bus";
}
