import type { Metadata } from "next";
import { NearbyScreen } from "@/components/places/NearbyScreen";
import { first } from "@/lib/server/first";
import { getRoutes } from "@/lib/server/timetable";

export const metadata: Metadata = {
  title: "Near you",
  description: "The closest TTC stops and stations, and how long the walk is.",
};

export default async function Page() {
  const routes = await first(getRoutes());
  const modes = Object.fromEntries((routes ?? []).map(({ id, mode }) => [id, mode]));
  return <NearbyScreen modes={modes} />;
}
