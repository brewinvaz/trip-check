import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StationBoard } from "@/components/board/StationBoard";
import { StopBoard } from "@/components/board/StopBoard";
import { stationName } from "@/components/places/stations";
import { getAlerts, getStationAnswer, getStopAnswer } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getStation, getStop } from "@/lib/server/timetable";

type Props = PageProps<"/board/[kind]/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind, id } = await params;
  const stop = kind === "stop" ? await getStop(id) : null;
  const station = kind === "station" ? await getStation(id) : null;
  const name = stop?.name ?? (station && stationName(station.name));
  return { title: name ? `Departures at ${name}` : "Board not found" };
}

export default async function Page({ params }: Props) {
  const { kind, id } = await params;
  if (kind === "stop") {
    const [stop, answer, alerts] = await Promise.all([
      getStop(id),
      first(getStopAnswer(id)),
      first(getAlerts()),
    ]);
    if (!stop) notFound();
    return (
      <StopBoard stop={stop} initial={answer ?? undefined} alerts={alerts} drawnAt={Date.now()} />
    );
  }
  if (kind !== "station") notFound();
  const [station, answer, alerts] = await Promise.all([
    getStation(id),
    first(getStationAnswer(id)),
    first(getAlerts()),
  ]);
  if (!station) notFound();
  return (
    <StationBoard
      station={station}
      initial={answer ?? undefined}
      alerts={alerts}
      drawnAt={Date.now()}
    />
  );
}
