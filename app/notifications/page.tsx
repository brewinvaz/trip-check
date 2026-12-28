import type { Metadata } from "next";
import { DeviceCard } from "@/components/account/DeviceCard";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { pageUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Notifications" };

export default async function Page() {
  const user = await pageUser();
  return (
    <>
      <PageHeader title="Notifications" back="/you" />
      <Card className="grid gap-3">
        <div>
          <h2 className="font-semibold">When you hear from us</h2>
          <p className="mt-1 text-mute text-sm">
            We watch each saved commute from an hour before it starts until it ends, on its days.
            You hear about a disruption once, and once more when it's over.
          </p>
        </div>
        {!user && (
          <ButtonLink href="/signin?next=/notifications">Sign in to turn them on</ButtonLink>
        )}
      </Card>
      {user && <DeviceCard steps />}
    </>
  );
}
