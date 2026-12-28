"use client";

import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { AlertsAnswer, Stop, StopAnswer } from "@/lib/types";
import { Board, BoardNote } from "./Board";
import { BoardRows } from "./BoardRows";
import { stopRows } from "./rows";

export function StopBoard({
  stop,
  initial,
  alerts,
  drawnAt,
}: {
  stop: Stop;
  initial?: StopAnswer;
  alerts?: AlertsAnswer;
  drawnAt: number;
}) {
  const at = encodeURIComponent(stop.id);
  const { data, error } = useLive<StopAnswer>(`/api/stops/${at}`, 15_000, initial);
  const news = useLive<AlertsAnswer>("/api/alerts", 60_000, alerts);
  const now = useNow(1_000, drawnAt);
  const rows = data ? stopRows(data, now) : [];
  return (
    <Board
      name={stop.name}
      back={`/stops/${at}`}
      feed={data?.feed ?? null}
      news={news.data}
      here={{
        routeIds: stop.routeIds,
        stopIds: [stop.id],
        stationIds: stop.stationId ? [stop.stationId] : [],
      }}
      now={now}
    >
      {rows.length > 0 ? (
        <BoardRows rows={rows} />
      ) : (
        <BoardNote>
          {data && "Nothing is coming right now"}
          {!data && (error ? "We can't get the times right now. We'll keep trying." : "Loading")}
        </BoardNote>
      )}
    </Board>
  );
}
