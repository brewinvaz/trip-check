"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { call } from "@/lib/client/api";
import type { User } from "@/lib/types";

export function SignedIn({ user }: { user: User }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    setError(null);
    try {
      await call("/api/signout", { method: "POST" });
      router.refresh();
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1">
          <span className="block text-mute text-sm">Signed in as</span>
          <b className="block wrap-anywhere font-semibold">{user.email}</b>
        </p>
        <Button kind="quiet" className="flex-none px-4 text-sm" busy={busy} onClick={signOut}>
          Sign out
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 font-medium text-bad text-sm">
          {error}
        </p>
      )}
    </Card>
  );
}
