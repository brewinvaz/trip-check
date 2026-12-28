import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StationScreen } from "@/components/places/StationScreen";
import { stationName } from "@/components/places/stations";
import { docksNear } from "@/lib/docks";
import { getAlerts, getDocks, getStationAnswer } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getStation } from "@/lib/server/timetable";

export async function generateMetadata({ params }: PageProps<"/stations/[id]">): Promise<Metadata> {
  const { id } = await params;
  const station = await getStation(id);
  return station
    ? {
        title: stationName(station.name),
        description: `The next trains, buses and streetcars at ${stationName(station.name)}.`,
      }
    : { title: "Station not found" };
}

export default async function Page({ params }: PageProps<"/stations/[id]">) {
  const { id } = await params;
  const [station, answer, alerts, bikes] = await Promise.all([
    getStation(id),
    first(getStationAnswer(id)),
    first(getAlerts()),
    first(getDocks()),
  ]);
  if (!station) notFound();
  const docks = bikes && { ...bikes, docks: docksNear(bikes.docks, station.lat, station.lon) };
  return (
    <StationScreen
      key={id}
      station={station}
      initial={answer ?? undefined}
      alerts={alerts}
      docks={docks}
      drawnAt={Date.now()}
    />
  );
}
