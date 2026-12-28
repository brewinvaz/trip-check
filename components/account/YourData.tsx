"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { call } from "@/lib/client/api";
import { useFocusBack } from "@/lib/client/useFocusBack";

/** Take the data, or leave. Deleting asks once more, with the words that say what goes. */
export function YourData() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const opener = useFocusBack<HTMLButtonElement>(asking);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await call("/api/me", { method: "DELETE" });
      router.refresh();
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card className="grid gap-3">
      <div className="opens flex items-center gap-3 rounded-xl">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Your data</h2>
          <p className="text-mute text-sm">Everything we store about you</p>
        </div>
        <a
          href="/api/me/export"
          download="trip-check.json"
          className="opener inline-flex min-h-11 items-center font-semibold text-sm text-teal underline decoration-teal/50 underline-offset-4"
        >
          Download
        </a>
      </div>
      <hr className="m-0 border-0 border-line border-t" />
      {asking ? (
        <div className="grid gap-3">
          <div>
            <h2 className="font-semibold">Delete your account?</h2>
            <p className="text-mute text-sm">
              Your commutes and settings go too. This can't be undone.
            </p>
          </div>
          {error && (
            <p role="alert" className="font-medium text-bad text-sm">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              kind="cancel"
              className="px-2"
              autoFocus
              disabled={busy}
              onClick={() => setAsking(false)}
            >
              Cancel
            </Button>
            <Button kind="delete" className="px-2" busy={busy} onClick={remove}>
              {busy ? "Deleting" : "Delete account"}
            </Button>
          </div>
        </div>
      ) : (
        <button
          ref={opener}
          type="button"
          onClick={() => setAsking(true)}
          className="-my-1.5 flex min-h-11 items-center font-semibold text-bad text-sm underline decoration-bad/50 underline-offset-4"
        >
          Delete my account
        </button>
      )}
    </Card>
  );
}
