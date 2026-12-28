"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui";
import { call, Refused } from "@/lib/client/api";
import type { Commute } from "@/lib/types";
import { RemindSwitch } from "./RemindSwitch";

/** The same switch as in the form, but it saves at once. */
export function RemindCard({ commute }: { commute: Commute }) {
  const router = useRouter();
  const [on, setOn] = useState(commute.remind);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function change(next: boolean) {
    setOn(next);
    setBusy(true);
    setProblem(null);
    try {
      await call(`/api/commutes/${commute.id}`, { method: "PATCH", body: { remind: next } });
      // Back would otherwise bring the old answer from the browser's memory.
      router.refresh();
    } catch (error) {
      setOn(!next);
      setProblem(error instanceof Refused ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="grid gap-2">
      <RemindSwitch on={on} onChange={change} busy={busy} />
      {problem && (
        <p role="alert" className="font-medium text-bad text-sm">
          {problem}
        </p>
      )}
    </Card>
  );
}
