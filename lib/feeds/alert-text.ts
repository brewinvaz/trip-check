import type { AlertKind } from "@/lib/types";

/** The feeds put "501 Queen:" or "Line 1 Yonge-University:" before what they say. */
const ABOUT = /^(?:Line )?(\d+)[A-Z]?\b[^:.]{0,60}: */;
/** What follows the thanks is about who owns the line. */
const THANKS = /[\s.]*\bthank you for your (?:patience|understanding|cooperation)\b.*$/i;
/** The TTC often forgets to end the sentence before this one. */
const SHUTTLES = /(?<=[^\s.,;:!?]) (?=Shuttle buses (?:are|will)\b)/g;
/** "Elevator 4B1L": riders don't know these codes. */
const CODE = /\b(Elevator|Escalator) (?=[\w-]*\d)[\w-]+/g;
const SLOW = /^Subway trains will move slower than usual (.+?) stations?\b.*$/i;

/** What an alert says, without the route in front or the thanks at the end. */
export function plain(text: string): string {
  const sentence = text
    .replace(/\s+/g, " ")
    .trim()
    .replace(ABOUT, "")
    .replace(THANKS, "")
    .replace(SHUTTLES, ". ")
    .replace(CODE, "$1")
    .replace(SLOW, "Slower trains $1")
    .replace(/\.$/, "");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** The number of the route or line that a sentence starts with. */
export const aboutRoute = (text: string): string | null => ABOUT.exec(text.trim())?.[1] ?? null;

/** "Castle Frank: Elevator out of service" starts with a station. */
export const aboutPlace = (text: string): string | null =>
  /^([^:]{2,40}):/.exec(text.trim())?.[1] ?? null;

/** "Eastbound", or null when a text names no way or more than one. */
export function wayIn(text: string | null | undefined): string | null {
  const ways = new Set(text?.toLowerCase().match(/\b(?:north|south|east|west)bound\b/g));
  const [way] = ways;
  return way && ways.size === 1 ? way.charAt(0).toUpperCase() + way.slice(1) : null;
}

export function kindInWords(text: string): AlertKind {
  if (/\b(?:elevator|escalator)\b/i.test(text)) return "access";
  if (/\bslower than usual\b/i.test(text)) return "slow_zone";
  if (/\bdetour/i.test(text)) return "detour";
  if (/\bbypass|\bnot stopping\b/i.test(text)) return "bypass";
  if (/\bno (?:\w+ )?service\b/i.test(text)) return "closure";
  if (/\bdelay/i.test(text)) return "delay";
  return "other";
}

/** The two ends in "between Queen and Union stations", or the one in "at Broadview Station". */
export function endsIn(text: string): [string, string] | null {
  const pair = /\b(?:between|from) ([\w.' -]+?) (?:and|to) ([\w.' -]+?) stations?\b/i.exec(text);
  if (pair?.[1] && pair[2]) return [pair[1], pair[2]];
  const one = /\bat ([\w.' -]+?) stations?\b/i.exec(text)?.[1];
  return one ? [one, one] : null;
}

/** The feeds also say when something is over, and that isn't an alert. */
export const isOver = (text: string): boolean => /\bregular service has resumed\b/i.test(text);
