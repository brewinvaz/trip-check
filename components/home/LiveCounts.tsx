import type { VehicleCounts } from "@/lib/types";

const some = (count: number, one: string, many: string) =>
  `${count.toLocaleString("en-CA")} ${count === 1 ? one : many}`;

/** One quiet line at the bottom of Home. It keeps its height when there is nothing to say. */
export function LiveCounts({ counts }: { counts: VehicleCounts | null }) {
  return (
    <p className="min-h-8 text-center text-[13px] text-mute tabular-nums">
      {counts?.feed.state === "live" && (
        <span className="glass inline-block px-4 py-1.5">
          {some(counts.buses, "bus", "buses")} and{" "}
          {some(counts.streetcars, "streetcar", "streetcars")} out now
        </span>
      )}
    </p>
  );
}
