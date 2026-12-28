import type { Metadata } from "next";
import { ButtonLink, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <PageHeader title="We can't find that page" />
      <Card className="grid gap-4 p-5">
        <p>
          The link may be old, or the route or stop may have changed its number. Search for it, or
          start from Home.
        </p>
        <div className="grid gap-2.5">
          <ButtonLink href="/search">Search routes and stops</ButtonLink>
          <ButtonLink href="/" kind="quiet">
            Go to Home
          </ButtonLink>
        </div>
      </Card>
    </>
  );
}
