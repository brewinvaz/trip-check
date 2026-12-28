import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { directionIn } from "@/components/route/direction";
import { dayParts } from "@/components/route/hours";
import { LineScreen } from "@/components/route/LineScreen";
import { RouteScreen } from "@/components/route/RouteScreen";
import { lineOf } from "@/lib/lines";
import { getAlerts, getLineStatuses, getRouteLive } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getLines, getRoute, getStations, routeHours } from "@/lib/server/timetable";

export const dynamic = "force-dynamic";
type Props = PageProps<"/routes/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const line = lineOf(id);
  if (line) return { title: `Line ${id} ${line.name}` };
  const answer = await first(getRoute(id));
  if (answer === null) return { title: "Route not found" };
  return { title: answer ? `${id} ${answer.route.name}` : "Route" };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ id }, { direction }] = await Promise.all([params, searchParams]);
  const shared = { id, asked: direction, now: Date.now() };
  return lineOf(id) ? <SubwayLine {...shared} /> : <SurfaceRoute {...shared} />;
}

interface Shared {
  id: string;
  /** The direction in the address, as it was written. */
  asked: string | string[] | undefined;
  now: number;
}

async function hoursOf(id: string, now: number) {
  const [hours = null, day] = await Promise.all([
    first(routeHours(id, new Date(now))),
    Promise.all(
      dayParts(now).map(async ({ name, at }) => ({
        name,
        hours: (await first(routeHours(id, at))) ?? [],
      })),
    ),
  ]);
  return { hours, day };
}

async function SurfaceRoute({ id, asked, now }: Shared) {
  const [answer, live, alerts, hours] = await Promise.all([
    getRoute(id),
    first(getRouteLive(id)),
    first(getAlerts()),
    hoursOf(id, now),
  ]);
  if (!answer) notFound();
  const direction = directionIn(asked, answer.paths);
  return <RouteScreen key={id} {...{ answer, live, alerts, direction, now }} {...hours} />;
}

async function SubwayLine({ id, asked, now }: Shared) {
  const [lines, all, statuses, alerts, hours] = await Promise.all([
    getLines(),
    getStations(),
    first(getLineStatuses()),
    first(getAlerts()),
    hoursOf(id, now),
  ]);
  const line = lines.find((one) => one.id === id);
  if (!line) notFound();
  const direction = directionIn(asked, []);
  const stations = line.stationIds.flatMap((stationId) => {
    const station = all.find((one) => one.id === stationId);
    return station ? [{ id: station.id, name: station.name, lineIds: station.lineIds }] : [];
  });
  return (
    <LineScreen key={id} {...{ line, stations, statuses, alerts, direction, now }} {...hours} />
  );
}
