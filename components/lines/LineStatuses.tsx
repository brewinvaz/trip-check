"use client";

import Link from "next/link";
import { useLive } from "@/lib/client/useLive";
import { LINES } from "@/lib/lines";
import { MINUTE } from "@/lib/time";
import type { LineStatus } from "@/lib/types";
import { Arrow } from "../Arrow";
import { LineDot, Mark, Row } from "../ui";
import { LINE_STATES, statusOf, summaryOf } from "./states";

/** The five lines: `row` is the compact one on Home, and `list` adds each name and reason. */
export function LineStatuses({
  layout,
  initial,
}: {
  layout: "row" | "list";
  initial?: LineStatus[];
}) {
  const { data, loading } = useLive<LineStatus[]>("/api/lines", MINUTE, initial);
  const lines = LINES.map((line) => ({ ...line, status: statusOf(line.id, data) }));
  const heading = (
    <header className="px-3.5 pt-2 pb-2.5">
      <h2 className="font-semibold text-[17px]">Subway and LRT lines</h2>
      <p className="h-5 truncate text-mute text-sm">
        {loading ? <Waiting /> : summaryOf(lines.map(({ status }) => status))}
      </p>
    </header>
  );

  if (layout === "row")
    return (
      <section aria-label="Subway and LRT lines" aria-busy={loading} className="glass p-1.5">
        {heading}
        <ul className="grid list-none grid-cols-5 gap-1 p-0">
          {lines.map(({ id, status }) => (
            <li key={id} className="opens rounded-[20px] border border-line bg-inner">
              <Link
                href={`/routes/${id}`}
                className="opener grid min-h-16 content-center justify-items-center gap-1.5 py-1.5 text-center text-[clamp(10.5px,3.1vw,12px)] text-ink no-underline"
              >
                <LineDot id={id} />
                {loading ? (
                  <Waiting />
                ) : (
                  <span
                    className={
                      status.state === "disrupted" ? "font-semibold text-bad" : "text-mute"
                    }
                  >
                    {LINE_STATES[status.state].word}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <section aria-label="Subway and LRT lines" aria-busy={loading} className="glass py-1">
      {heading}
      <ul className="list-none divide-y divide-line p-0">
        {lines.map(({ id, name, status }) => {
          const { word, tone, icon } = LINE_STATES[status.state];
          return (
            <li key={id} className="opens">
              <Link
                href={`/routes/${id}`}
                className="opener block px-3.5 py-1 text-ink no-underline"
              >
                <Row
                  start={<LineDot id={id} size={28} />}
                  title={name}
                  detail={status.reason}
                  end={
                    <span className="flex flex-none items-center gap-2">
                      {loading ? (
                        <Waiting />
                      ) : (
                        <Mark icon={icon} tone={tone}>
                          {word}
                        </Mark>
                      )}
                      <Arrow />
                    </span>
                  }
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const Waiting = () => (
  <span className="shimmer block h-4 w-12">
    <span className="sr-only">Loading</span>
  </span>
);
