import type { Metadata } from "next";
import { SearchScreen } from "@/components/search/SearchScreen";
import { first } from "@/lib/server/first";
import { getRoutes, search } from "@/lib/server/timetable";

export const metadata: Metadata = {
  title: "Search",
  description: "Find a TTC route, stop or station by its name or number.",
};

export default async function Page({ searchParams }: PageProps<"/search">) {
  const { q } = await searchParams;
  const text = (Array.isArray(q) ? q[0] : q)?.slice(0, 60) ?? "";
  const [answer, routes] = await Promise.all([
    text.trim() ? first(search(text)) : undefined,
    first(getRoutes()),
  ]);
  const modes = Object.fromEntries((routes ?? []).map(({ id, mode }) => [id, mode]));
  return <SearchScreen text={text} answer={answer} modes={modes} />;
}
