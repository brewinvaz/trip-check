/** "504 King:", "Line 1 (Yonge-University):" or "501, 504:" at the start of the TTC's words. */
const LABEL = /^(?:Line )?\d+[A-Z]?\b[^:.]{0,60}:\s+/;
const FIRST_NUMBER = /^(?:Line )?\d+[A-Z]?\b/;

/** "504: Detour via Queen St". Words that already start with every route stay as they are. */
export function withRoutes(text: string, labels: string[]): string {
  const label = LABEL.exec(text)?.[0] ?? "";
  const start = label || (FIRST_NUMBER.exec(text)?.[0] ?? "");
  const says = (route: string) =>
    new RegExp(`\\b${route.replace("Line ", "")}[A-Z]?\\b`).test(start);
  if (labels.every(says)) return text;
  return `${labels.join(" and ")}: ${text.slice(label.length)}`;
}

/** A note's first sentence. A longer word before the full stop tells an end from "St. Clair". */
export const firstSentence = (text: string) => text.split(/(?<=[a-z]{4})\.\s+(?=[A-Z])/)[0] ?? text;
