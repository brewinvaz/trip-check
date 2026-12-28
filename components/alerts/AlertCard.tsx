import Link from "next/link";
import { lineOf } from "@/lib/lines";
import type { Alert, Mode } from "@/lib/types";
import { Icon } from "../Icon";
import { LineDot, RouteBadge, Status } from "../ui";
import { opensOf, routeHref } from "./opens";
import { ALERT_KINDS, moreOf, whenOf, whereOf } from "./words";

const SHOWN = 8;

/** `names` are station names by id. With them, the card says which stations it covers. */
export function AlertCard({
  alert,
  now,
  names = {},
  here,
}: {
  alert: Alert;
  now: number;
  names?: Record<string, string>;
  /** The page this card is on, like "/routes/504", so the card doesn't open it again. */
  here?: string;
}) {
  const { word, tone } = ALERT_KINDS[alert.kind];
  const where = whereOf(alert, names);
  const more = moreOf(alert);
  const when = whenOf(alert, now);
  const { card, routeIds } = opensOf(alert, here);
  return (
    <article className={`glass grid grid-cols-1 gap-1.5 px-4 pt-2 pb-4 ${card ? "opens" : ""}`}>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <About alert={alert} />
        <span className="flex flex-none items-center gap-2">
          <Status tone={tone}>{word}</Status>
          {card && <Icon name="next" size={16} className="-mr-1 text-mute" />}
        </span>
      </div>
      <h3 className="font-medium">
        {card ? (
          <Link href={card.href} className="opener text-ink no-underline">
            {alert.title}
            <span className="sr-only">. {card.says}</span>
          </Link>
        ) : (
          alert.title
        )}
      </h3>
      {more && <p className="whitespace-pre-line text-sm">{more}</p>}
      {(where || when) && (
        <p className="text-mute text-sm">{[where, when].filter(Boolean).join(". ")}</p>
      )}
      {routeIds.length > 0 && <Pick alert={alert} here={here} />}
    </article>
  );
}

function About({ alert: { kind, routeIds, mode } }: { alert: Alert }) {
  const [only] = routeIds;
  if (!only) return <span className="font-semibold text-sm">All of the TTC</span>;
  const line = routeIds.length === 1 && mode === "subway" ? lineOf(only) : undefined;
  if (line)
    return (
      <span className="flex min-w-0 items-center gap-2.5 font-semibold">
        <LineDot id={line.id} size={30} />
        <span className="leading-tight">{line.name}</span>
      </span>
    );
  if (routeIds.length > 1 && kind !== "access")
    return <span className="font-semibold text-sm">{routeIds.length} routes</span>;
  return (
    <span className="flex gap-1.5">
      {routeIds.map((id) => (
        <RouteBadge key={id} id={id} mode={modeOf(id, mode)} />
      ))}
    </span>
  );
}

/** Several routes, each with its own button. */
function Pick({ alert: { routeIds, mode, direction }, here }: { alert: Alert; here?: string }) {
  const others = routeIds.filter((id) => `/routes/${id}` !== here);
  const button = (id: string) => (
    <Link
      key={id}
      href={routeHref(id, direction)}
      className="inline-flex min-h-11 items-center gap-1 rounded-[13px] border border-teal/55 bg-quiet py-1 pr-1.5 pl-2 text-teal no-underline transition active:scale-[.98] hover:border-teal"
    >
      <span className="sr-only">Open </span>
      <RouteBadge id={id} mode={modeOf(id, mode)} />
      <Icon name="next" size={14} />
    </Link>
  );
  const rest = others.slice(SHOWN);
  return (
    <div className="mt-1.5 flex flex-wrap gap-2">
      {others.slice(0, SHOWN).map(button)}
      {rest.length > 0 && (
        <details className="group contents">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-[13px] border border-teal/55 bg-quiet px-3 font-semibold text-sm text-teal group-open:hidden [&::-webkit-details-marker]:hidden">
            {rest.length} more
          </summary>
          <div className="flex flex-wrap gap-2">{rest.map(button)}</div>
        </details>
      )}
    </div>
  );
}

/** A subway alert can name the buses that stand in for the trains. */
function modeOf(id: string, mode: Mode | null): Mode {
  if (mode === "bus" || mode === "streetcar") return mode;
  return lineOf(id) ? "subway" : "bus";
}
