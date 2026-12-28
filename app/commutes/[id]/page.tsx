import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CommuteScreen } from "@/components/commutes/CommuteScreen";
import { commuteAlerts } from "@/lib/server/commute-alerts";
import { findCommute } from "@/lib/server/commute-store";
import { commuteAnswer } from "@/lib/server/commutes";
import { first } from "@/lib/server/first";
import { pageUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Your commute" };

export default async function Page({ params }: PageProps<"/commutes/[id]">) {
  const { id } = await params;
  const user = await pageUser();
  if (!user) redirect(`/signin?next=/commutes/${encodeURIComponent(id)}`);
  const commute = await findCommute(user.id, id);
  if (!commute) notFound();
  const [answer, alerts] = await Promise.all([
    first(commuteAnswer(user, id)),
    first(commuteAlerts(user, id)),
  ]);
  return <CommuteScreen commute={commute} initial={answer} alerts={alerts} now={Date.now()} />;
}
