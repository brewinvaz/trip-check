"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { Button, ButtonLink, Card } from "@/components/ui";
import { call, Refused } from "@/lib/client/api";
import { useFocusBack } from "@/lib/client/useFocusBack";
import type { Commute } from "@/lib/types";

/** Edit and Delete. Deleting asks once more, in place. */
export function EditOrDelete({ commute }: { commute: Commute }) {
  const router = useRouter();
  const question = useRef<HTMLDivElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const [asking, setAsking] = useState(false);
  const opener = useFocusBack<HTMLButtonElement>(asking);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // The buttons and the question replace each other, so focus moves along with them.
  useEffect(() => {
    if (asking) question.current?.focus();
    else if (asked.current) buttons.current?.querySelector("button")?.focus();
    asked.current = asking;
  }, [asking]);

  async function remove() {
    setBusy(true);
    setProblem(null);
    try {
      await call(`/api/commutes/${commute.id}`, { method: "DELETE" });
      router.replace("/");
      router.refresh();
    } catch (error) {
      setProblem(error instanceof Refused ? error.message : "That didn't work. Try again.");
      setBusy(false);
    }
  }

  if (!asking)
    return (
      <Pair ref={buttons}>
        <ButtonLink href={`/commutes/${commute.id}/edit`} kind="quiet">
          Edit
        </ButtonLink>
        <Button ref={opener} kind="delete" onClick={() => setAsking(true)}>
          Delete
        </Button>
      </Pair>
    );
  return (
    <Card className="p-[18px]">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Escape is a second way to press "Keep it" */}
      <div
        ref={question}
        tabIndex={-1}
        onKeyDown={(event) => event.key === "Escape" && !busy && setAsking(false)}
        className="grid gap-3.5 outline-none"
      >
        <p className="wrap-anywhere font-semibold">Delete {commute.name}? This can't be undone.</p>
        {problem && (
          <p role="alert" className="font-medium text-bad text-sm">
            {problem}
          </p>
        )}
        <Pair>
          <Button kind="cancel" onClick={() => setAsking(false)}>
            Keep it
          </Button>
          <Button kind="delete" busy={busy} onClick={remove}>
            {busy ? "Deleting" : "Delete it"}
          </Button>
        </Pair>
      </div>
    </Card>
  );
}

const Pair = ({ children, ref }: { children: ReactNode; ref?: Ref<HTMLDivElement> }) => (
  <div ref={ref} className="grid grid-cols-2 gap-2.5">
    {children}
  </div>
);
