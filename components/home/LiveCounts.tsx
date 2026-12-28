import Link from "next/link";
import { Arrow } from "@/components/Arrow";
import type { VehicleCounts } from "@/lib/types";

const some = (count: number, one: string, many: string) =>
  `${count.toLocaleString("en-CA")} ${count === 1 ? one : many}`;

/** The way to the map at the bottom of Home. It keeps its height when there is nothing to say. */
export function LiveCounts({ counts }: { counts: VehicleCounts | null }) {
  return (
    <p className="min-h-11 text-center text-[13.5px] tabular-nums">
      {counts?.feed.state === "live" && (
        <Link
          href="/map"
          className="glass opens inline-flex min-h-11 items-center gap-2 whitespace-nowrap px-4 text-ink no-underline max-[360px]:text-[12px]"
        >
          {some(counts.buses, "bus", "buses")} and{" "}
          {some(counts.streetcars, "streetcar", "streetcars")} out now
          <Arrow />
        </Link>
      )}
    </p>
  );
}
