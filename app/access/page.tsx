import type { Metadata } from "next";
import { AccessScreen } from "@/components/access/AccessScreen";
import { getAlerts } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getStations } from "@/lib/server/timetable";

export const metadata: Metadata = { title: "Elevators and step-free stations" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const [all, alerts] = await Promise.all([getStations(), first(getAlerts())]);
  const stations = all
    .map(({ id, name, lineIds, platforms }) => ({ id, name, lineIds, platforms }))
    .sort((a, b) => a.name.localeCompare(b.name, "en-CA"));
  return <AccessScreen stations={stations} alerts={alerts} now={Date.now()} />;
}
