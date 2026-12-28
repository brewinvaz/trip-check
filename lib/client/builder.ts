import { WEEKDAYS } from "@/lib/client/words";
import { gapText, joins } from "@/lib/commutes/gap";
import type { CommuteInput, Place, Ride, RideOption, Step } from "@/lib/types";

export const MAX_RIDES = 4;
export const LONGEST_WALK = 60;

/** A ride while it is being chosen: the place, then the route, then where it ends. */
export interface RideDraft {
  key: number;
  kind: "ride";
  /** The name is only known when it came from a search. */
  place: (Place & { name?: string }) | null;
  route: Pick<Ride, "routeId" | "mode" | "directionId" | "fromId"> | null;
  toId: string;
}

export interface WalkDraft {
  key: number;
  kind: "walk";
  /** As typed. */
  minutes: string;
  place: string;
}

export type StepDraft = RideDraft | WalkDraft;

export interface CommuteDraft extends Omit<CommuteInput, "steps"> {
  steps: StepDraft[];
}

export interface DraftErrors {
  name?: string;
  days?: string;
  times?: string;
  /** Something about the whole trip. */
  trip?: string;
  /** By the step's key. */
  steps: Record<number, string>;
}

const nextKey = (steps: StepDraft[]) => Math.max(0, ...steps.map(({ key }) => key)) + 1;

export const rideFrom = (steps: StepDraft[], place: RideDraft["place"] = null): RideDraft => ({
  key: nextKey(steps),
  kind: "ride",
  place,
  route: null,
  toId: "",
});

export const newWalk = (steps: StepDraft[]): WalkDraft => ({
  key: nextKey(steps),
  kind: "walk",
  minutes: "",
  place: "",
});

export const emptyDraft = (): CommuteDraft => ({
  name: "",
  days: WEEKDAYS,
  start: "08:00",
  end: "09:00",
  steps: [rideFrom([])],
  remind: false,
});

/** A saved commute, or the way back from one. A stop that had no match is empty, so it is asked again. */
export function draftOf({ name, days, start, end, steps, remind }: CommuteInput): CommuteDraft {
  return {
    remind,
    name,
    days,
    start,
    end,
    steps: steps.map((step, n) => {
      if (step.kind === "walk")
        return {
          key: n + 1,
          kind: "walk",
          minutes: String(step.minutes),
          place: step.place ?? "",
        };
      const { routeId, mode, directionId, fromId, toId } = step;
      if (!fromId) return { ...rideFrom([]), key: n + 1 };
      return {
        key: n + 1,
        kind: "ride",
        place: { kind: mode === "subway" ? "station" : "stop", id: fromId },
        route: { routeId, mode, directionId, fromId },
        toId,
      };
    }),
  };
}

export function toInput(draft: CommuteDraft): CommuteInput {
  return {
    name: draft.name.trim(),
    days: [...draft.days].sort((a, b) => a - b),
    start: draft.start,
    end: draft.end,
    // A draft that was kept in the browser can be older than this choice.
    remind: draft.remind === true,
    steps: draft.steps.flatMap((step): Step[] => {
      if (step.kind === "walk")
        return [{ kind: "walk", minutes: Number(step.minutes), place: step.place.trim() || null }];
      return step.route ? [{ kind: "ride", ...step.route, toId: step.toId }] : [];
    }),
  };
}

/** What a step still needs, or null when it is finished. */
export function stepError(step: StepDraft): string | null {
  if (step.kind === "walk") {
    const minutes = Number(step.minutes);
    const fine =
      step.minutes !== "" && Number.isInteger(minutes) && minutes >= 1 && minutes <= LONGEST_WALK;
    return fine ? null : `Say how long the walk is, from 1 to ${LONGEST_WALK} minutes.`;
  }
  if (!step.place) return "Choose where you get on.";
  if (!step.route) return "Choose what you take.";
  return step.toId ? null : "Choose where you get off.";
}

export const isDone = (step: StepDraft) => stepError(step) === null;
export const ridesIn = (steps: StepDraft[]) => steps.filter(({ kind }) => kind === "ride").length;

/** What to fix before saving, or null. The server checks it all again. */
export function checkDraft(draft: CommuteDraft): DraftErrors | null {
  const errors: DraftErrors = { steps: {} };
  if (!draft.name.trim()) errors.name = "Give this commute a name.";
  if (draft.days.length === 0) errors.days = "Choose at least one day.";
  if (!draft.start || !draft.end) errors.times = "Choose when you leave and when you arrive.";
  else if (draft.start === draft.end) errors.times = "These can't be the same time.";
  if (ridesIn(draft.steps) === 0) errors.trip = "Add at least one ride.";
  draft.steps.forEach((step, n) => {
    const twice = step.kind === "walk" && draft.steps[n - 1]?.kind === "walk";
    const error = twice ? "This is a second walk in a row. Make them one walk." : stepError(step);
    if (error) errors.steps[step.key] = error;
  });
  const { steps, ...rest } = errors;
  return Object.keys(steps).length + Object.keys(rest).length > 0 ? errors : null;
}

/** Puts what the server refused beside its field. Its `code` names the field, such as "steps.2". */
export function errorFrom(code: string, message: string, steps: StepDraft[]): DraftErrors | null {
  if (code === "name" || code === "days") return { [code]: message, steps: {} };
  if (code === "start" || code === "end") return { times: message, steps: {} };
  if (code === "steps") return { trip: message, steps: {} };
  const step = code.startsWith("steps.") ? steps[Number(code.slice(6))] : undefined;
  return step ? { steps: { [step.key]: message } } : null;
}

/** The choice a ride was made from. A subway line leaves a station both ways, so where it ends decides. */
export function optionFor(options: RideOption[] | null, ride: RideDraft): RideOption | null {
  const { route, toId } = ride;
  if (!options || !route) return null;
  const same = options.filter(
    (option) =>
      option.routeId === route.routeId &&
      option.directionId === route.directionId &&
      option.fromId === route.fromId,
  );
  return same.find(({ to }) => to.some(({ id }) => id === toId)) ?? same[0] ?? null;
}

/** Where the next ride starts: where the last one ended, or the station that stop is at. */
export function placeAfter(option: RideOption | null, toId: string): RideDraft["place"] {
  return option?.to.find(({ id }) => id === toId)?.place ?? null;
}

/** What to say when a ride doesn't start where the one before it ended, or null. */
export function gapBefore(
  [before, end]: [RideDraft, RideOption | null],
  [ride, start]: [RideDraft, RideOption | null],
): string | null {
  const to = end?.to.find(({ id }) => id === before.toId);
  if (!to || !start || !isDone(ride)) return null;
  const atStation = (place: Place | null) => (place?.kind === "station" ? place.id : null);
  const from = { id: start.fromId, name: start.fromName, at: start.fromAt };
  const next = { ...from, stationId: atStation(ride.place) };
  const last = { ...to, stationId: atStation(to.place) };
  return joins(last, next) ? null : gapText(last, next);
}

/** Night routes are numbered in the 300s. Most trips are by day, so they come last. */
export function dayFirst(options: RideOption[]): RideOption[] {
  const night = ({ routeId }: RideOption) => Number(/^3\d\d$/.test(routeId));
  return [...options].sort((a, b) => night(a) - night(b));
}
