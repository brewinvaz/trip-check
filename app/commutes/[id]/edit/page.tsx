import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CommuteForm } from "@/components/commutes/CommuteForm";
import { draftOf } from "@/lib/client/builder";
import { findCommute } from "@/lib/server/commute-store";
import { first } from "@/lib/server/first";
import { savedRides } from "@/lib/server/saved-rides";
import { pageUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Edit commute" };

export default async function Page({ params }: PageProps<"/commutes/[id]/edit">) {
  const { id } = await params;
  const address = `/commutes/${id}/edit`;
  const user = await pageUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(address)}`);
  const commute = await findCommute(user.id, id);
  if (!commute) notFound();
  return (
    <CommuteForm
      id={id}
      title="Edit commute"
      address={address}
      start={draftOf(commute)}
      rides={(await first(savedRides(commute))) ?? []}
    />
  );
}
