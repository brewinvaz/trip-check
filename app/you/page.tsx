import type { Metadata } from "next";
import { DeviceCard } from "@/components/account/DeviceCard";
import { InstallCard } from "@/components/account/InstallCard";
import { Look } from "@/components/account/Look";
import { SignedIn } from "@/components/account/SignedIn";
import { YourData } from "@/components/account/YourData";
import { ButtonLink, Card, CardLink, PageHeader } from "@/components/ui";
import { pageUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "You" };

export default async function Page() {
  const user = await pageUser();
  return (
    <>
      <PageHeader title="You" />
      {user ? (
        <SignedIn user={user} />
      ) : (
        <Card className="grid gap-3">
          <div>
            <h2 className="font-semibold">Save your commute</h2>
            <p className="text-mute text-sm">
              See if your trip is okay before you leave, and hear when it isn't. Sign in with a code
              by email. No password.
            </p>
          </div>
          <ButtonLink href="/signin?next=/you">Sign in</ButtonLink>
        </Card>
      )}
      {user && <DeviceCard />}
      <Look />
      <Card className="opens flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Where the answers come from</h2>
          <p className="text-mute text-sm">Each source, and how fresh it is</p>
        </div>
        <CardLink href="/sources">See sources</CardLink>
      </Card>
      {user && <YourData />}
      <InstallCard />
    </>
  );
}
