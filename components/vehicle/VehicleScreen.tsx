"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { VehicleDetail } from "@/lib/types";
import { Icon } from "../Icon";
import { CREDITS_PILL, Credits } from "../map/Credits";
import { useMapFocus } from "../map/focus";
import { Sheet } from "../map/Sheet";
import { PageHeader } from "../ui";
import { VehicleCard } from "./VehicleCard";

/** One vehicle, with the map keeping it in the middle. On a phone it floats over the map. */
export function VehicleScreen({
  id,
  initial,
  now,
}: {
  id: string;
  initial?: VehicleDetail;
  now: number;
}) {
  const router = useRouter();
  useMapFocus({ vehicleId: id, follow: true });
  const back = `/map?vehicle=${encodeURIComponent(id)}`;
  return (
    <>
      <div className="hidden wide:block">
        <PageHeader title="Following" back={back} />
      </div>
      <h1 className="sr-only wide:hidden">Following</h1>
      <Link
        href={back}
        aria-label="Back to the map"
        className="glass-map pointer-events-auto fixed! top-[max(20px,env(safe-area-inset-top))] left-4 grid size-[54px] place-items-center rounded-[20px]! text-ink wide:hidden"
      >
        <Icon name="back" />
      </Link>
      <div className="pointer-events-auto fixed inset-x-4 bottom-[calc(max(18px,env(safe-area-inset-bottom))+84px)] grid grid-cols-[minmax(0,1fr)] gap-2 wide:static wide:mt-3">
        <Credits className={`${CREDITS_PILL} wide:hidden`} />
        <Sheet label="Vehicle" onClose={() => router.push(back)}>
          {(open) => (
            <VehicleCard id={id} initial={initial} now={now} every={open} follow={false} />
          )}
        </Sheet>
      </div>
    </>
  );
}
