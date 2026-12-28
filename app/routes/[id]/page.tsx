import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RouteScreen } from "@/components/route/RouteScreen";
import { getAlerts, getRouteLive } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { getRoute } from "@/lib/server/timetable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/routes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const answer = await first(getRoute(id));
  return { title: answer ? `${id} ${answer.route.name}` : "Route" };
}

export default async function Page({ params, searchParams }: PageProps<"/routes/[id]">) {
  const [{ id }, { direction }] = await Promise.all([params, searchParams]);
  const [answer, live, alerts] = await Promise.all([
    getRoute(id),
    first(getRouteLive(id)),
    first(getAlerts()),
  ]);
  if (!answer) notFound();
  return (
    <RouteScreen
      answer={answer}
      live={live}
      alerts={alerts}
      direction={direction === "1" ? 1 : 0}
      now={Date.now()}
    />
  );
}
