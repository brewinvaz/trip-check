"use client";

import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { FeedStatus } from "@/lib/types";
import { Card, Failed, Loading, PageHeader, Status } from "../ui";
import { sourceText } from "./words";

export interface SourceRow {
  id: string;
  name: string;
  what: string;
  feed: FeedStatus;
}

export function SourcesScreen({ initial, now }: { initial?: SourceRow[]; now: number }) {
  const { data, error, refresh } = useLive<SourceRow[]>("/api/sources", 15_000, initial);
  const time = useNow(5000, now);
  return (
    <>
      <PageHeader title="Where the data comes from" back="/you" />
      {error && <Failed error={error.message} onRetry={refresh} />}
      {!data && !error && (
        // As tall as the list, so the card under it stays where it is.
        <div className="min-h-[690px]">
          <Loading rows={6} />
        </div>
      )}
      {data && (
        <Card className="py-1.5!">
          <ul className="list-none divide-y divide-line p-0">
            {data.map(({ id, name, what, feed }) => {
              const { word, tone, updated } = sourceText(id, feed, time);
              return (
                <li key={id} className="grid gap-0.5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="min-w-0 font-semibold text-base">{name}</h2>
                    <Status tone={tone}>{word}</Status>
                  </div>
                  <p className="text-sm">{what}</p>
                  <p className="text-mute text-sm tabular-nums">{updated}</p>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <Card>
        <h2 className="font-semibold text-base">When a source stops</h2>
        <p className="mt-1 text-sm">
          We take its old times and places off the screen, because they could be wrong. They come
          back as soon as it does.
        </p>
      </Card>
    </>
  );
}
