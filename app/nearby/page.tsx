import type { Metadata } from "next";
import { MiddleScreen } from "@/components/places/MiddleScreen";
import { NearbyScreen } from "@/components/places/NearbyScreen";
import { NearList } from "@/components/places/NearList";
import { PageHeader } from "@/components/ui";
import { middleIn } from "@/lib/map/middle";
import { first } from "@/lib/server/first";
import { getRoutes, nearby } from "@/lib/server/timetable";

export async function generateMetadata({ searchParams }: PageProps<"/nearby">): Promise<Metadata> {
  return {
    title: middleIn(await searchParams) ? "Near the middle of the map" : "Near you",
    description: "The closest TTC stops and stations, and how long the walk is.",
  };
}

export default async function Page({ searchParams }: PageProps<"/nearby">) {
  const at = middleIn(await searchParams);
  if (at === "outside")
    return (
      <>
        <PageHeader title="Near the middle of the map" back="/map" />
        <NearList places={[]} of="there" />
      </>
    );
  const [routes, answer] = await Promise.all([
    first(getRoutes()),
    at ? first(nearby(at[1], at[0])) : undefined,
  ]);
  const modes = Object.fromEntries((routes ?? []).map(({ id, mode }) => [id, mode]));
  return at ? (
    <MiddleScreen at={at} answer={answer} modes={modes} />
  ) : (
    <NearbyScreen modes={modes} />
  );
}
