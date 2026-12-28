"use client";

import { useRef } from "react";
import { Icon } from "@/components/Icon";
import { Button, Card, TextButton } from "@/components/ui";
import {
  type DraftErrors,
  gapBefore,
  isDone,
  MAX_RIDES,
  newWalk,
  placeAfter,
  rideFrom,
  ridesIn,
  type StepDraft,
} from "@/lib/client/builder";
import { Answering, Question } from "./Question";
import { RideEditor } from "./RideEditor";
import { StepRow } from "./StepRow";
import { useOption } from "./useRides";
import { WalkEditor } from "./WalkEditor";

/** Which step is being filled in, how it was before, and whether the person said that was all. */
export interface Progress {
  open: number | null;
  before: StepDraft | null;
  finished: boolean;
}

export function progressOf(steps: StepDraft[]): Progress {
  const next = steps.find((step) => !isDone(step));
  return { open: next?.key ?? null, before: null, finished: !next };
}

/** A trip is a list of steps. After each one: another ride, a walk, or done? */
export function TripEditor({
  steps,
  errors,
  progress: { open, before, finished },
  onSteps,
  onProgress,
  onFinished,
}: {
  steps: StepDraft[];
  errors: DraftErrors | null;
  progress: Progress;
  onSteps: (steps: StepDraft[]) => void;
  onProgress: (progress: Progress) => void;
  onFinished: () => void;
}) {
  const answering = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const last = steps.at(-1);
  const lastRide = last?.kind === "ride" && isDone(last) ? last : null;
  const { option: lastOption, loading } = useOption(lastRide);

  /** Shows the trip with whatever still needs an answer open. */
  const show = (next: StepDraft[], opened?: StepDraft) => {
    answering.current = true;
    onSteps(next);
    const waiting = opened ?? next.find((step) => !isDone(step));
    onProgress({ open: waiting?.key ?? null, before: null, finished });
  };
  const swap = (step: StepDraft) => steps.map((one) => (one.key === step.key ? step : one));
  const change = (step: StepDraft) => {
    answering.current = true;
    onSteps(swap(step));
  };
  const insert = (at: number, step: StepDraft) => show(steps.toSpliced(at, 0, step), step);
  const remove = (step: StepDraft) => {
    const left = steps.filter(({ key }) => key !== step.key);
    show(left.length > 0 ? left : [rideFrom(steps)]);
    // The button that was pressed is gone.
    title.current?.focus();
  };
  const ask = (done: boolean) => {
    answering.current = true;
    onProgress({ open: null, before: null, finished: done });
  };

  return (
    <Answering value={answering}>
      <Card className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2 ref={title} tabIndex={-1} className="font-semibold text-[17px] outline-none">
            Your trip
          </h2>
          {steps[0]?.kind === "ride" && (
            <AddWalk onClick={() => insert(0, newWalk(steps))}>Start with a walk</AddWalk>
          )}
        </div>
        {errors?.trip && (
          <p role="alert" data-error className="font-medium text-bad text-sm">
            {errors.trip}
          </p>
        )}
        <ol className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0">
          {steps.map((step, n) => {
            const editing = open === step.key;
            const error = errors?.steps[step.key];
            const between = finished && step.kind === "ride" && steps[n + 1]?.kind === "ride";
            const was = before?.key === step.key ? before : null;
            return (
              <li
                key={step.key}
                data-error={error ? "" : undefined}
                className="grid grid-cols-[minmax(0,1fr)] gap-3 border-line border-t pt-3"
              >
                {error && !(editing && step.kind === "walk") && (
                  <p role="alert" className="font-medium text-bad text-sm">
                    {error}
                  </p>
                )}
                {!editing && !error && <Gap before={steps[n - 1]} step={step} />}
                {!editing && (
                  <StepRow
                    step={step}
                    first={n === 0}
                    onChange={() => {
                      answering.current = true;
                      onProgress({ open: step.key, before: step, finished });
                    }}
                  />
                )}
                {editing && step.kind === "ride" && (
                  <RideEditor ride={step} onChange={change} onDone={(ride) => show(swap(ride))} />
                )}
                {editing && step.kind === "walk" && (
                  <WalkEditor
                    walk={step}
                    first={n === 0}
                    problem={error}
                    onChange={change}
                    onDone={() => show(steps)}
                  />
                )}
                {editing && (was || steps.length > 1) && (
                  <div className="flex flex-wrap gap-x-5">
                    {was && (
                      <TextButton onClick={() => show(swap(was))}>Keep it as it was</TextButton>
                    )}
                    {steps.length > 1 && (
                      <TextButton onClick={() => remove(step)} className="text-bad!">
                        {step.kind === "walk" ? "Remove this walk" : "Remove this ride"}
                      </TextButton>
                    )}
                  </div>
                )}
                {between && (
                  <AddWalk onClick={() => insert(n + 1, newWalk(steps))}>Add a walk here</AddWalk>
                )}
              </li>
            );
          })}
        </ol>
        {open === null && !finished && (
          <div className="border-line border-t pt-3">
            <Question key={`then ${last?.key}`} text="Then?">
              <div className="flex flex-wrap gap-2">
                {ridesIn(steps) < MAX_RIDES && (
                  <Button
                    kind="quiet"
                    disabled={loading}
                    onClick={() =>
                      insert(
                        steps.length,
                        rideFrom(steps, lastRide && placeAfter(lastOption, lastRide.toId)),
                      )
                    }
                  >
                    Another ride
                  </Button>
                )}
                {last?.kind === "ride" && (
                  <Button kind="quiet" onClick={() => insert(steps.length, newWalk(steps))}>
                    Walk
                  </Button>
                )}
                {ridesIn(steps) > 0 && (
                  <Button
                    kind="quiet"
                    onClick={() => {
                      ask(true);
                      onFinished();
                    }}
                  >
                    Done
                  </Button>
                )}
              </div>
            </Question>
          </div>
        )}
        {open === null && finished && (
          <Button kind="quiet" onClick={() => ask(false)}>
            <Icon name="plus" size={18} />
            Add to the end
          </Button>
        )}
      </Card>
    </Answering>
  );
}

/** Changing or removing a ride can leave the next one starting somewhere else. */
function Gap({ before, step }: { before: StepDraft | undefined; step: StepDraft }) {
  const last = before?.kind === "ride" ? before : null;
  const ride = step.kind === "ride" ? step : null;
  const { option: end } = useOption(last);
  const { option: start } = useOption(ride);
  const gap = last && ride && gapBefore([last, end], [ride, start]);
  if (!gap) return null;
  return (
    <p role="alert" className="font-medium text-bad text-sm">
      {gap}
    </p>
  );
}

function AddWalk({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <TextButton onClick={onClick}>
      <Icon name="plus" size={16} />
      {children}
    </TextButton>
  );
}
