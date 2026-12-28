"use client";

import { Icon } from "@/components/Icon";
import { TextButton } from "@/components/ui";
import { isDone, type StepDraft } from "@/lib/client/builder";
import { routeWord, shortTowards, walkText } from "@/lib/client/words";
import { RideMark } from "./RideMark";
import { useOption } from "./useRides";

/** A step that is filled in: where from, and where to under it. */
export function StepRow({
  step,
  first,
  onChange,
}: {
  step: StepDraft;
  first: boolean;
  onChange: () => void;
}) {
  const ride = step.kind === "ride" ? step : null;
  const { option, loading } = useOption(ride);
  const to = option?.to.find(({ id }) => id === ride?.toId)?.name;
  const what =
    step.kind === "walk"
      ? "the walk"
      : `the ride on ${ride?.route ? routeWord(ride.route) : "this route"}`;
  return (
    <div className="flex min-h-12 items-center gap-3">
      {ride?.route && <RideMark {...ride.route} />}
      {step.kind === "walk" && (
        <span className="grid size-[30px] flex-none place-items-center text-mute">
          <Icon name="walk" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {step.kind === "walk" ? (
          <p className="wrap-anywhere font-medium">
            {walkText({ minutes: Number(step.minutes), place: step.place.trim() || null }, first)}
          </p>
        ) : loading ? (
          <span role="status" aria-label="Loading this ride" className="shimmer block h-10" />
        ) : option && to ? (
          <>
            <p className="font-medium">
              {option.fromName}
              {step.route?.mode === "subway" && `, towards ${shortTowards(option.towards)}`}
            </p>
            <p className="text-[13.5px] text-mute">to {to}</p>
          </>
        ) : (
          <p className="font-medium">
            {isDone(step)
              ? "This ride isn't in the timetable any more. Change it or remove it."
              : "This ride isn't finished."}
          </p>
        )}
      </div>
      <TextButton onClick={onChange} aria-label={`Change ${what}`}>
        Change
      </TextButton>
    </div>
  );
}
