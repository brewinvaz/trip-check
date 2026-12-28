import type { Alert } from "@/lib/types";
import { stationsBetween } from "./alert-places";
import { type AlertData, isDisruption, modeOf, unique, wordsKey } from "./alert-rules";
import { aboutRoute, endsIn, kindInWords, plain, wayIn } from "./alert-text";
import type { Entity } from "./gtfs";

/** Reminders for people on board, and news that something is over. */
const NOT_NEWS = /proof of payment|look both ways|regular service has resumed/i;

const moment = (seconds: number | undefined) =>
  seconds ? new Date(seconds * 1000).toISOString() : null;

/** Alerts as the buses show them. The feed says little beyond the words, so the words decide. */
export function readBusAlert({ alert }: Entity, data: AlertData): Alert | null {
  const words = [alert?.descriptionText, alert?.headerText];
  const text = words.map((part) => part?.translation?.[0]?.text).find(Boolean);
  if (!alert || !text || NOT_NEWS.test(text)) return null;
  const about = aboutRoute(text);
  const listed = unique((alert.informedEntity ?? []).map(({ routeId }) => routeId ?? ""));
  // An alert about a line is sent to the buses that meet it, and it isn't about those.
  const routeIds =
    about && data.routes.has(about) ? [about] : listed.filter((id) => data.routes.has(id));
  const kind = kindInWords(text);
  const line = about ? data.lines.get(about) : undefined;
  const ends = endsIn(text);
  const keys = (routeIds.length ? routeIds : [""]).map((id) => wordsKey(id, text));
  return {
    id: keys[0] ?? wordsKey("", text),
    keys,
    kind,
    disruption: isDisruption(kind),
    mode: modeOf(routeIds, data),
    routeIds,
    stopIds: [],
    stationIds: line && ends ? stationsBetween(ends[0], ends[1], line, data.stations) : [],
    direction: wayIn(text),
    title: plain(text),
    description: "",
    startsAt: moment(alert.activePeriod?.[0]?.start),
    endsAt: moment(alert.activePeriod?.[0]?.end),
  };
}
