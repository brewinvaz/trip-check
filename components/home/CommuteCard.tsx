import Link from "next/link";
import { Arrow } from "@/components/Arrow";
import { Card, Status, VERDICTS } from "@/components/ui";
import { whenText } from "@/lib/client/words";
import type { CommuteAnswer } from "@/lib/types";

/** A commute that isn't on soonest: its name, one line of why, and its answer. */
export function CommuteCard({
  answer: { commute, verdict },
  now,
}: {
  answer: CommuteAnswer;
  now: number;
}) {
  const { tone, word } = VERDICTS[verdict.level];
  return (
    <Card className="opens flex items-center justify-between gap-4 px-[18px] py-4">
      <div className="min-w-0">
        <Link
          href={`/commutes/${commute.id}`}
          className="opener block truncate font-semibold text-ink no-underline"
        >
          {commute.name}
        </Link>
        <p className="line-clamp-2 text-[13.5px] text-mute">
          {verdict.reasons[0] ?? whenText(verdict, now)}
        </p>
      </div>
      <span className="flex flex-none items-center gap-2.5">
        <Status tone={tone}>{word}</Status>
        <Arrow />
      </span>
    </Card>
  );
}
