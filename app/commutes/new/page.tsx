import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CommuteForm } from "@/components/commutes/CommuteForm";
import { Card, Note } from "@/components/ui";
import { draftOf, emptyDraft, isDone } from "@/lib/client/builder";
import { wayBack } from "@/lib/server/commutes";
import { first } from "@/lib/server/first";
import { savedRides } from "@/lib/server/saved-rides";
import { pageUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "New commute" };

/** An empty form or, with `?back=<id>`, one that is filled in with the way back from that commute. */
export default async function Page({ searchParams }: PageProps<"/commutes/new">) {
  const { back } = await searchParams;
  const address = back ? `/commutes/new?back=${encodeURIComponent(String(back))}` : "/commutes/new";
  const user = await pageUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(address)}`);
  if (!back)
    return (
      <CommuteForm
        id={null}
        title="New commute"
        address={address}
        start={emptyDraft()}
        rides={[]}
      />
    );

  const found = await first(wayBack(user, String(back)));
  const start = found ? draftOf(found) : emptyDraft();
  const rides = found ? await first(savedRides(found)) : [];
  return (
    <CommuteForm id={null} title="The way back" address={address} start={start} rides={rides ?? []}>
      {!found ? (
        <Note title="We couldn't work out the way back">Fill it in here instead.</Note>
      ) : start.steps.every(isDone) ? (
        <Card className="px-[18px] py-3">Check the times and stops, then save.</Card>
      ) : (
        <Note title="One of your stops had no match">
          We couldn't find a stop close by for the other direction. Choose it below, then save.
        </Note>
      )}
    </CommuteForm>
  );
}
