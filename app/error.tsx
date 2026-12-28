"use client";

import { useEffect } from "react";
import { Button, ButtonLink, Card, PageHeader } from "@/components/ui";

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <>
      <PageHeader title="Something went wrong" />
      <Card className="grid gap-4 p-5">
        <p>This screen didn't load, and it's our fault. Try again in a moment.</p>
        <div className="grid gap-2.5">
          <Button onClick={retry}>Try again</Button>
          <ButtonLink href="/" kind="quiet">
            Go to Home
          </ButtonLink>
        </div>
      </Card>
    </>
  );
}
