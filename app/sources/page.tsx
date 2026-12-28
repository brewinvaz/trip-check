import type { Metadata } from "next";
import { SourcesScreen } from "@/components/sources/SourcesScreen";
import { getSources } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";

export const metadata: Metadata = { title: "Where the data comes from" };
export const dynamic = "force-dynamic";

export default async function Page() {
  return <SourcesScreen initial={await first(getSources())} now={Date.now()} />;
}
