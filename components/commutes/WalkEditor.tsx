"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { LONGEST_WALK, stepError, type WalkDraft } from "@/lib/client/builder";
import { Question } from "./Question";

/** How long a walk is and, if it helps, what is at the end of it. */
export function WalkEditor({
  walk,
  first,
  problem,
  onChange,
  onDone,
}: {
  walk: WalkDraft;
  /** The trip starts with it, so its place is where it comes from. */
  first: boolean;
  problem: string | undefined;
  onChange: (walk: WalkDraft) => void;
  onDone: () => void;
}) {
  const minutes = useRef<HTMLDivElement>(null);
  const [tried, setTried] = useState(false);
  const error = (tried ? stepError(walk) : null) ?? problem;
  const save = () => {
    setTried(true);
    if (stepError(walk)) minutes.current?.querySelector("input")?.focus();
    else onDone();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    save();
  };
  return (
    <Question text="How long is the walk?">
      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3" ref={minutes}>
        <Field label="Minutes">
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={LONGEST_WALK}
            value={walk.minutes}
            aria-invalid={Boolean(error)}
            onKeyDown={onKeyDown}
            onChange={(event) => onChange({ ...walk, minutes: event.target.value })}
          />
        </Field>
        <Field label={first ? "From (optional)" : "To (optional)"}>
          <Input
            value={walk.place}
            maxLength={40}
            autoComplete="off"
            placeholder={first ? "Home" : "Office"}
            onKeyDown={onKeyDown}
            onChange={(event) => onChange({ ...walk, place: event.target.value })}
          />
        </Field>
      </div>
      {error && (
        <p role="alert" className="font-medium text-bad text-sm">
          {error}
        </p>
      )}
      <Button kind="quiet" onClick={save}>
        Save walk
      </Button>
    </Question>
  );
}
