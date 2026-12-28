import type { AlertsAnswer, Station } from "@/lib/types";
import { Card, Status, type Tone } from "../ui";
import { type StepFree, stepFreeAt } from "./access";

export const STEP_FREE: Record<StepFree, { word: string; tone: Tone; why: string }> = {
  yes: {
    word: "Step-free",
    tone: "ok",
    why: "Every platform has a step-free way in. No elevator is out.",
  },
  no: { word: "Not step-free", tone: "mute", why: "At least one platform has only stairs." },
  elevator_out: {
    word: "Elevator out",
    tone: "bad",
    why: "An elevator is out, so you might not reach every platform.",
  },
  unknown: {
    word: "We don't know",
    tone: "mute",
    why: "We can't check the elevators right now, so don't count on it.",
  },
};

/** For a station's own screen. */
export function StepFreeToday({
  station,
  alerts,
}: {
  station: Pick<Station, "id" | "platforms">;
  alerts: AlertsAnswer | null;
}) {
  const { word, tone, why } = STEP_FREE[stepFreeAt(station, alerts)];
  return (
    <Card className="grid gap-1">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Step-free today</h2>
        <Status tone={tone}>{word}</Status>
      </div>
      <p className="text-mute text-sm">{why}</p>
    </Card>
  );
}
