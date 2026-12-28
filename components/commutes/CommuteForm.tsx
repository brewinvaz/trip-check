"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import {
  Button,
  ButtonLink,
  Card,
  Chip,
  Field,
  Input,
  Note,
  PageHeader,
  TextButton,
} from "@/components/ui";
import { call, Refused } from "@/lib/client/api";
import {
  type CommuteDraft,
  checkDraft,
  type DraftErrors,
  errorFrom,
  toInput,
} from "@/lib/client/builder";
import { isOvernight } from "@/lib/client/words";
import type { Commute, RideOption } from "@/lib/types";
import { DaysField } from "./DaysField";
import { forgetDraft, keepDraft, keptDraft } from "./kept";
import { RemindSwitch } from "./RemindSwitch";
import { progressOf, TripEditor } from "./TripEditor";
import { SavedRides } from "./useRides";

const NAMES = ["Work", "Home", "School"];

/** Makes a commute, or changes the one with `id`. `address` is this page, for coming back after signing in. */
export function CommuteForm({
  id,
  title,
  address,
  start,
  rides,
  children,
}: {
  id: string | null;
  title: string;
  address: string;
  start: CommuteDraft;
  /** The choices behind the rides in `start`, with their names. */
  rides: RideOption[];
  children?: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(start);
  const [progress, setProgress] = useState(() => progressOf(start.steps));
  const [errors, setErrors] = useState<DraftErrors | null>(null);
  const [problem, setProblem] = useState<Refused | null>(null);
  const [saving, setSaving] = useState(false);
  const [restored, setRestored] = useState(false);
  const back = id ? `/commutes/${id}` : "/";

  const touched = useRef(false);

  const open = (next: CommuteDraft, finished = true) => {
    setDraft(next);
    const asked = progressOf(next.steps);
    setProgress({ ...asked, finished: asked.finished && finished });
  };

  // Only this browser knows about it, so it can't be in what the server drew.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the form opens
  useEffect(() => {
    const kept = keptDraft(address);
    if (!kept) return;
    open(kept.draft, kept.finished);
    setRestored(true);
  }, []);

  const { finished } = progress;
  useEffect(() => {
    if (touched.current) keepDraft(address, { draft, finished });
  }, [address, draft, finished]);

  const change = (part: Partial<CommuteDraft>) => {
    const next = { ...draft, ...part };
    touched.current = true;
    setDraft(next);
    // Once someone has tried to save, errors go away as they are fixed.
    if (errors) setErrors(checkDraft(next));
  };

  // Takes people to the first thing to fix, wherever it is.
  const [failed, setFailed] = useState(0);
  useEffect(() => {
    if (failed === 0) return;
    const first = form.current?.querySelector<HTMLElement>("[data-error]");
    first?.scrollIntoView({ block: "center" });
    first?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
  }, [failed]);

  const refuse = (found: DraftErrors) => {
    setErrors(found);
    const bad = draft.steps.find(({ key }) => found.steps[key]);
    if (bad) setProgress({ ...progress, open: bad.key });
    setFailed((count) => count + 1);
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    const found = checkDraft(draft);
    if (found) return refuse(found);
    setErrors(null);
    setSaving(true);
    try {
      const saved = await call<Commute>(id ? `/api/commutes/${id}` : "/api/commutes", {
        method: id ? "PUT" : "POST",
        body: toInput(draft),
      });
      touched.current = false;
      forgetDraft(address);
      // Replaces the form, so Back doesn't return to it and save the commute twice.
      router.replace(`/commutes/${saved.id}`);
      router.refresh();
    } catch (error) {
      setSaving(false);
      const refused = error instanceof Refused ? error : new Refused(0, {});
      const field = errorFrom(refused.code, refused.message, draft.steps);
      if (field) refuse(field);
      else setProblem(refused);
    }
  }

  return (
    <SavedRides value={rides}>
      <PageHeader title={title} back={back} />
      {children}
      {restored && (
        <Card className="flex items-center justify-between gap-3 px-[18px] py-2">
          <span>We kept what you filled in.</span>
          <TextButton
            onClick={() => {
              forgetDraft(address);
              touched.current = false;
              open(start);
              setErrors(null);
              setRestored(false);
            }}
          >
            Start again
          </TextButton>
        </Card>
      )}
      <form ref={form} onSubmit={save} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <Card className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <div data-error={errors?.name ? "" : undefined} className="grid gap-2">
            <Field label="Name" error={errors?.name}>
              <Input
                value={draft.name}
                maxLength={60}
                autoComplete="off"
                placeholder="Such as School run"
                aria-invalid={Boolean(errors?.name)}
                onChange={(event) => change({ name: event.target.value })}
              />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {NAMES.map((name) => (
                <Chip
                  key={name}
                  on={draft.name === name}
                  onClick={() => change({ name })}
                  className="min-h-11"
                >
                  {name}
                </Chip>
              ))}
            </div>
          </div>
          <DaysField days={draft.days} error={errors?.days} onChange={(days) => change({ days })} />
          <div data-error={errors?.times ? "" : undefined} className="grid gap-2">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <Time
                label="I leave at"
                value={draft.start}
                invalid={Boolean(errors?.times)}
                onChange={(value) => change({ start: value })}
              />
              <Time
                label="I arrive by"
                value={draft.end}
                invalid={Boolean(errors?.times)}
                onChange={(value) => change({ end: value })}
              />
            </div>
            {errors?.times && (
              <p role="alert" className="font-medium text-bad text-sm">
                {errors.times}
              </p>
            )}
            {isOvernight(draft) && (
              <p className="text-mute text-sm">This trip ends the next day.</p>
            )}
          </div>
          <RemindSwitch on={draft.remind === true} onChange={(remind) => change({ remind })} />
        </Card>
        <TripEditor
          steps={draft.steps}
          errors={errors}
          progress={progress}
          onSteps={(steps) => change({ steps })}
          onProgress={setProgress}
          onFinished={() => {
            const next = draft.name.trim() ? "button[type=submit]" : "input";
            form.current?.querySelector<HTMLElement>(next)?.focus();
          }}
        />
        {problem && <NotSaved problem={problem} address={address} />}
        <div className="grid grid-cols-[1fr_2fr] gap-2.5">
          <Button
            kind="cancel"
            onClick={() => {
              touched.current = false;
              forgetDraft(address);
              router.push(back);
            }}
            className="bg-inner"
          >
            Cancel
          </Button>
          <Button type="submit" busy={saving}>
            {saving ? "Saving" : "Save commute"}
          </Button>
        </div>
      </form>
    </SavedRides>
  );
}

function NotSaved({ problem, address }: { problem: Refused; address: string }) {
  if (problem.status !== 401)
    return <Note title="This commute isn't saved yet">{problem.message}</Note>;
  return (
    <Card className="grid gap-3">
      <p role="alert">
        You've been signed out. Sign in again to save this. What you filled in will still be here.
      </p>
      <ButtonLink href={`/signin?next=${encodeURIComponent(address)}`} kind="quiet">
        Sign in
      </ButtonLink>
    </Card>
  );
}

function Time({
  label,
  value,
  invalid,
  onChange,
}: {
  label: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <Input
        type="time"
        value={value}
        required
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
        className="appearance-none tabular-nums [&::-webkit-date-and-time-value]:text-left"
      />
    </Field>
  );
}
