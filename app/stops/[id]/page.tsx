import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StopScreen } from "@/components/places/StopScreen";
import { docksNear } from "@/lib/docks";
import { getAlerts, getDocks, getStopAnswer } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getStop } from "@/lib/server/timetable";

export async function generateMetadata({ params }: PageProps<"/stops/[id]">): Promise<Metadata> {
  const { id } = await params;
  const stop = await getStop(id);
  return stop
    ? { title: stop.name, description: `The next TTC arrivals at ${stop.name}, stop ${stop.id}.` }
    : { title: "Stop not found" };
}

export default async function Page({ params }: PageProps<"/stops/[id]">) {
  const { id } = await params;
  const [stop, answer, alerts, bikes] = await Promise.all([
    getStop(id),
    first(getStopAnswer(id)),
    first(getAlerts()),
    first(getDocks()),
  ]);
  if (!stop) notFound();
  const docks = bikes && { ...bikes, docks: docksNear(bikes.docks, stop.lat, stop.lon) };
  return (
    <StopScreen
      key={id}
      stop={stop}
      initial={answer ?? undefined}
      alerts={alerts}
      docks={docks}
      drawnAt={Date.now()}
    />
  );
}
