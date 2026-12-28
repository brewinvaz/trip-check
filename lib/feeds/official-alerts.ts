import { atToronto, minutesOf } from "@/lib/time";
import type { Alert, AlertKind } from "@/lib/types";
import { stationNamed, stationsBetween } from "./alert-places";
import { type AlertData, isDisruption, modeOf, unique, wordsKey } from "./alert-rules";
import { aboutPlace, isOver, kindInWords, plain, wayIn } from "./alert-text";

/** One item of the TTC's service alerts. The list isn't documented, so nothing is certain to be there. */
export interface OfficialAlert {
  id?: string | null;
  route?: string | null;
  activePeriod?: { start?: string | null; end?: string | null } | null;
  stopStart?: string | null;
  stopEnd?: string | null;
  stops?: string[] | null;
  title?: string | null;
  headerText?: string | null;
  description?: string | null;
  effect?: string | null;
  effectDesc?: string | null;
  direction?: string | null;
}

const KINDS: Record<string, AlertKind> = {
  ACCESSIBILITY_ISSUE: "access",
  NO_SERVICE: "closure",
  DETOUR: "detour",
  SIGNIFICANT_DELAYS: "delay",
};

function kindOf({ effect, effectDesc, title, headerText }: OfficialAlert): AlertKind {
  if (/reduced speed/i.test(effectDesc ?? "")) return "slow_zone";
  if (/bypass/i.test(effectDesc ?? "")) return "bypass";
  return KINDS[effect ?? ""] ?? kindInWords(`${title ?? ""} ${headerText ?? ""}`);
}

/** These are Toronto times with a Z behind them, and the year 1 means "not known". */
export function momentOf(value: string | null | undefined): string | null {
  const [, date, time] = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)/.exec(value ?? "") ?? [];
  if (!date || !time || date.startsWith("0001")) return null;
  return atToronto(date, minutesOf(time)).toISOString();
}

export function readOfficial(source: OfficialAlert, data: AlertData): Alert | null {
  const text = source.title || source.headerText;
  if (!source.id || !text || source.effect === "NO_EFFECT" || isOver(text)) return null;
  const kind = kindOf(source);
  const id = `ttc:${source.id}`;
  const named = (source.route ?? "").split(",").map((part) => part.trim());
  const routeIds = unique(named.filter((route) => data.routes.has(route)));
  const lines = routeIds.flatMap((route) => data.lines.get(route) ?? []);
  const alert: Alert = {
    id,
    keys: [id, ...routeIds.map((route) => wordsKey(route, text))],
    kind,
    disruption: isDisruption(kind),
    mode: modeOf(routeIds, data),
    routeIds,
    // On the subway these are platforms, and the stations say it better.
    stopIds: lines.length ? [] : unique(source.stops ?? []),
    stationIds: unique(
      lines.flatMap((line) =>
        stationsBetween(source.stopStart, source.stopEnd, line, data.stations),
      ),
    ),
    direction: wayIn(source.direction) ?? wayIn(text),
    title: plain(text),
    description: plain(source.description ?? ""),
    startsAt: momentOf(source.activePeriod?.start),
    endsAt: momentOf(source.activePeriod?.end),
  };
  return kind === "access" ? atStation(alert, source, data) : alert;
}

/** An elevator belongs to its station, not to every bus route that stops there. */
function atStation(alert: Alert, source: OfficialAlert, data: AlertData): Alert {
  const station = stationNamed(aboutPlace(source.headerText ?? "") ?? "", data.stations);
  // The end is only a forecast. While the alert is still listed, the elevator is still out.
  const out = { ...alert, keys: [alert.id], direction: null, stopIds: [], endsAt: null };
  if (!station) return out;
  return {
    ...out,
    mode: "subway",
    routeIds: station.lineIds,
    stationIds: [station.id],
    title: `${station.name}: ${alert.title.charAt(0).toLowerCase()}${alert.title.slice(1)}`,
  };
}
