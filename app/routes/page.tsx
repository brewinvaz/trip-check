import type { Metadata } from "next";
import { BrowseScreen } from "@/components/route/BrowseScreen";
import { getRoutes } from "@/lib/server/timetable";

export const metadata: Metadata = { title: "Routes" };
export const dynamic = "force-dynamic";

export default async function Page() {
  return <BrowseScreen routes={await getRoutes()} />;
}
