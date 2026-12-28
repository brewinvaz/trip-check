import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignIn } from "@/components/account/SignIn";
import { Card } from "@/components/ui";
import { ownPath } from "@/lib/own-path";
import { pageUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: PageProps<"/signin">) {
  const next = ownPath((await searchParams).next);
  if (await pageUser()) redirect(next);
  return (
    <>
      <div className="h-20 wide:h-24" />
      <SignIn next={next} />
      <Card>
        <h2 className="font-semibold">No password needed</h2>
        <p className="mt-1 text-mute">
          The map, arrivals and alerts work without signing in. An account is for saved commutes.
        </p>
      </Card>
    </>
  );
}
