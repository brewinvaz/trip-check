"use client";

import { useEffect } from "react";
import { ErrorPage } from "@/components/errors/ErrorPage";
import { Button, ButtonLink } from "@/components/ui";

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <ErrorPage
      code={500}
      title="Something went wrong"
      text="That's our fault, so try again in a moment."
    >
      <Button onClick={retry}>Try again</Button>
      <ButtonLink href="/" kind="quiet">
        Go to Home
      </ButtonLink>
    </ErrorPage>
  );
}
