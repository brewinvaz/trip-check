"use client";

import { useLive } from "@/lib/client/useLive";
import { MINUTE } from "@/lib/time";
import type { OnTime } from "@/lib/types";
import { onTimeText } from "./on-time";

/** One on-time figure for the whole network, with a bar. It goes inside a card. */
export function OnTimeBar({ initial }: { initial?: OnTime }) {
  const { data, loading } = useLive<OnTime>("/api/on-time", MINUTE, initial);
  const text = onTimeText(data);
  return (
    <section
      aria-label="How many buses and streetcars are on time"
      aria-busy={loading}
      className="grid min-h-[104px] content-center gap-3"
    >
      {text ? (
        <>
          <p className="flex items-baseline justify-between gap-3">
            <span>
              <b className="font-semibold text-[30px] tabular-nums leading-none tracking-[-.04em]">
                {text.percent}
              </b>{" "}
              <span className="text-mute">on time</span>
            </span>
            <span className="text-mute text-sm tabular-nums">{text.of}</span>
          </p>
          <div aria-hidden="true" className="flex h-2 gap-1">
            {text.parts
              .filter(({ count }) => count > 0)
              .map(({ key, color, count }) => (
                <i
                  key={key}
                  className="min-w-2 rounded-full"
                  style={{ background: color, flexGrow: count }}
                />
              ))}
          </div>
          <ul className="flex list-none flex-wrap justify-between gap-x-3 gap-y-1 p-0 text-[13px]">
            {text.parts.map(({ key, word, color, count }) => (
              <li key={key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <i className="size-2 rounded-full" style={{ background: color }} />
                {word}
                <span className="sr-only">: {count}</span>
              </li>
            ))}
          </ul>
        </>
      ) : loading ? (
        <>
          <span role="status" className="sr-only">
            Loading
          </span>
          <span className="shimmer h-7 w-1/2" />
          <span className="shimmer h-2" />
          <span className="shimmer h-4" />
        </>
      ) : (
        <p className="text-mute text-sm">
          We can't tell how many are on time right now. We'll keep checking.
        </p>
      )}
    </section>
  );
}
