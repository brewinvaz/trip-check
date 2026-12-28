import type { Metadata } from "next";
import { type Choice, choiceIn, type FirstAnswer } from "@/components/map/choice";
import { MapScreen } from "@/components/map/MapScreen";
import {
  getLineStatuses,
  getOnTime,
  getStationAnswer,
  getStopAnswer,
  getTrain,
  getVehicle,
  getVehicles,
} from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getRoute } from "@/lib/server/timetable";

export const metadata: Metadata = { title: "Live map" };

async function answerFor({ kind, id }: Choice): Promise<FirstAnswer> {
  if (kind === "vehicle") return { kind, id, answer: await first(getVehicle(id)) };
  if (kind === "train") return { kind, id, answer: await first(getTrain(id)) };
  if (kind === "route") return { kind, id, answer: await first(getRoute(id)) };
  if (kind === "stop") return { kind, id, answer: await first(getStopAnswer(id)) };
  if (kind === "station") return { kind, id, answer: await first(getStationAnswer(id)) };
  return { kind, id };
}

async function countVehicles() {
  const answer = await first(getVehicles());
  if (answer?.feed.state !== "live") return null;
  const buses = answer.vehicles.filter(({ mode }) => mode === "bus").length;
  return { buses, streetcars: answer.vehicles.length - buses };
}

export default async function Page({ searchParams }: PageProps<"/map">) {
  const asked = await searchParams;
  const choice = choiceIn((key) => [asked[key]].flat()[0]);
  const [counts, answer, lines, onTime] = await Promise.all([
    countVehicles(),
    choice ? answerFor(choice) : null,
    first(getLineStatuses()),
    first(getOnTime()),
  ]);
  return (
    <MapScreen first={answer} counts={counts} lines={lines} onTime={onTime} now={Date.now()} />
  );
}
