"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { clock } from "@/lib/time";
import type { Alert, AlertsAnswer, FeedStatus } from "@/lib/types";
import { Icon } from "../Icon";
import { alertsHere, type Here } from "../places/alerts";
import { Mark, Source } from "../ui";
import { useAwake } from "./useAwake";

const corner =
  "inline-flex min-h-12 items-center gap-2 rounded-2xl bg-quiet text-teal border border-teal/55 hover:border-teal px-4 font-semibold no-underline";

/** "504: Detour via Queen St" */
function alertText({ routeIds, mode, title }: Alert): string {
  const routes = routeIds.slice(0, 3).join(", ");
  return routes ? `${mode === "subway" ? "Line " : ""}${routes}: ${title}` : title;
}

function fillScreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

/** The frame of a departure board: the name, the time, the rows, and a way out. Always dark. */
export function Board({
  name,
  back,
  feed,
  news,
  here,
  now,
  children,
}: {
  name: string;
  back: string;
  feed: FeedStatus | null;
  news: AlertsAnswer | null;
  here: Here;
  now: number;
  children: ReactNode;
}) {
  const awake = useAwake();
  const [canFill, setCanFill] = useState(false);
  useEffect(() => setCanFill(document.fullscreenEnabled), []);
  const alert =
    news?.feed.state === "live"
      ? alertsHere(news.active, here).find(({ disruption }) => disruption)
      : undefined;
  return (
    <main className="always-dark fixed inset-0 grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[2vmin] bg-ground p-[max(16px,3vmin)] text-ink">
      <header className="flex items-start justify-between gap-6 border-line border-b pb-[2vmin]">
        <h1 className="line-clamp-3 min-w-0 text-balance font-semibold text-[length:clamp(26px,6.4vmin,92px)] leading-[1.05] tracking-[-.03em]">
          {name}
        </h1>
        <time
          dateTime={new Date(now).toISOString()}
          className="flex-none font-semibold text-[length:clamp(26px,6.4vmin,92px)] tabular-nums leading-[1.05] tracking-[-.03em]"
        >
          {clock(now)}
        </time>
      </header>
      {children}
      <footer className="grid gap-[1.6vmin]">
        {alert && (
          <div className="warn px-[2vmin] py-[1.4vmin]">
            <p className="line-clamp-2 font-medium text-[length:clamp(16px,3.4vmin,46px)] leading-snug">
              {alertText(alert)}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {feed && <Source feed={feed} now={now} />}
            {/* Known only in the browser, so their places are kept and the rows don't move. */}
            <span className={awake ? "" : "invisible"}>
              <Mark icon="sun">Screen stays on</Mark>
            </span>
          </span>
          <span className="flex gap-2.5">
            <button
              type="button"
              onClick={fillScreen}
              className={`${corner} ${canFill ? "" : "invisible"}`}
            >
              <Icon name="fit" size={18} />
              Fill the screen
            </button>
            <Link href={back} className={corner}>
              <Icon name="close" size={18} />
              Close
            </Link>
          </span>
        </div>
      </footer>
    </main>
  );
}

/** Said in place of the rows. */
export const BoardNote = ({ children }: { children: ReactNode }) => (
  <p className="self-center text-balance text-center font-medium text-[length:clamp(22px,5vmin,72px)] text-mute">
    {children}
  </p>
);
