import { draftOf, optionFor } from "@/lib/client/builder";
import type { CommuteInput, RideOption } from "@/lib/types";
import { rideOptions } from "./timetable";

/** The choice behind each ride of a commute, with its names, so that its form is drawn complete. */
export async function savedRides(commute: CommuteInput): Promise<RideOption[]> {
  const found = await Promise.all(
    draftOf(commute).steps.map(async (step) =>
      step.kind === "ride" && step.place ? optionFor(await rideOptions(step.place), step) : null,
    ),
  );
  return found.filter((option) => option !== null);
}
