"use client";

import { useLive } from "@/lib/client/useLive";
import { useNow } from "@/lib/client/useNow";
import type { AlertsAnswer, Station, StationAnswer } from "@/lib/types";
import { stationName } from "../places/stations";
import { Board, BoardNote } from "./Board";
import { BoardRows } from "./BoardRows";
import { stationRows } from "./rows";

export function StationBoard({
  station,
  initial,
  alerts,
  drawnAt,
}: {
  station: Station;
  initial?: StationAnswer;
  alerts?: AlertsAnswer;
  drawnAt: number;
}) {
  const at = encodeURIComponent(station.id);
  const { data, error } = useLive<StationAnswer>(`/api/stations/${at}`, 15_000, initial);
  const news = useLive<AlertsAnswer>("/api/alerts", 60_000, alerts);
  const now = useNow(1_000, drawnAt);
  const feeds = data?.trains.map(({ feed }) => feed) ?? [];
  const rows = data ? stationRows(data) : [];
  return (
    <Board
      name={stationName(station.name)}
      back={`/stations/${at}`}
      feed={feeds.find(({ state }) => state === "live") ?? feeds[0] ?? null}
      news={news.data}
      here={{ routeIds: station.lineIds, stopIds: [], stationIds: [station.id] }}
      now={now}
    >
      {rows.length > 0 ? (
        <BoardRows rows={rows} />
      ) : (
        <BoardNote>
          {data && "No trains are due right now"}
          {!data && (error ? "We can't get the times right now. We'll keep trying." : "Loading")}
        </BoardNote>
      )}
    </Board>
  );
}
