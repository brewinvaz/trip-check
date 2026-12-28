import type { Metadata } from "next";
import { AlertsScreen } from "@/components/alerts/AlertsScreen";
import { getAlerts } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getStations } from "@/lib/server/timetable";

export const metadata: Metadata = { title: "Alerts" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const [alerts, stations = []] = await Promise.all([first(getAlerts()), first(getStations())]);
  const names = Object.fromEntries(stations.map(({ id, name }) => [id, name]));
  return <AlertsScreen initial={alerts} names={names} now={Date.now()} />;
}
