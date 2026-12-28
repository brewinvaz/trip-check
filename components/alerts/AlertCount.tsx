"use client";

import { useLive } from "@/lib/client/useLive";
import type { AlertCount as Answer } from "@/lib/types";

/** How many disruptions are on, over the bell in the toolbar. It floats, so nothing moves when it changes. */
export function AlertCount({ initial }: { initial?: Answer }) {
  const { data } = useLive<Answer>("/api/alerts/count", 60_000, initial);
  const count = data?.disruptions ?? 0;
  if (!count) return null;
  return (
    <span className="absolute -top-1.5 left-3 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-slow px-1 font-semibold text-[11px] text-ground tabular-nums leading-none">
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{`${count} on now`}</span>
    </span>
  );
}
