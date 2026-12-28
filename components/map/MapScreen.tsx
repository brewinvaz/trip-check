"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFocusBack } from "@/lib/client/useFocusBack";
import type { LineStatus, OnTime } from "@/lib/types";
import { Icon } from "../Icon";
import { LineStatuses } from "../lines/LineStatuses";
import { OnTimeBar } from "../lines/OnTimeBar";
import { VehicleCard } from "../vehicle/VehicleCard";
import { Controls } from "./Controls";
import { CREDITS_PILL, Credits } from "./Credits";
import { type Choice, choiceIn, type FirstAnswer, focusOn } from "./choice";
import { DockCard } from "./DockCard";
import { Filters } from "./Filters";
import { useMapFocus } from "./focus";
import { RouteCard, StationCard, StopCard } from "./PlaceCards";
import { RoadCard } from "./RoadCard";
import { Sheet } from "./Sheet";
import type { Counts } from "./state";
import { TrainCard } from "./TrainCard";

const NAMES = {
  vehicle: "Vehicle",
  train: "Train",
  route: "Route",
  stop: "Stop",
  station: "Station",
  dock: "Bike Share",
  road: "Road closure",
} as const;

export interface MapScreenProps {
  first: FirstAnswer | null;
  counts: Counts | null;
  lines?: LineStatus[];
  onTime?: OnTime;
  now: number;
}

/**
 * On a phone, this floats over the map. In a wide window it is the panel's content, and the map has its
 * own controls.
 */
export function MapScreen({ first, counts, lines, onTime, now }: MapScreenProps) {
  const params = useSearchParams();
  const choice = choiceIn((key) => params.get(key));
  useMapFocus(focusOn(choice));
  const close = () => window.history.pushState(null, "", "/map");
  // A closed card gives the focus to "Stops near you", or to the title where that isn't shown.
  const title = useFocusBack<HTMLHeadingElement>(choice !== null);
  const near = useFocusBack<HTMLAnchorElement>(choice !== null);

  return (
    <>
      <h1
        ref={title}
        tabIndex={-1}
        className="sr-only wide:not-sr-only wide:block wide:h-[86px] wide:px-1.5 wide:pt-1 wide:font-semibold wide:text-[27px] wide:tracking-[-.03em]"
      >
        Live map
      </h1>
      <div className="fixed inset-x-4 top-[max(20px,env(safe-area-inset-top))] grid grid-cols-[minmax(0,1fr)] gap-3 wide:static">
        <Link
          href="/search"
          className="glass-map pointer-events-auto flex min-h-[54px] items-center gap-3 rounded-[20px]! px-4 text-mute no-underline wide:hidden"
        >
          <Icon name="search" className="text-ink" />
          Search a route, stop or station
        </Link>
        <div className="pointer-events-auto -m-1 overflow-x-auto p-1 [scrollbar-width:none] wide:hidden">
          <Filters initial={counts} chipClass="glass-map rounded-[15px]!" />
        </div>
        <div className="pointer-events-auto justify-self-end wide:hidden">
          <Controls />
        </div>
      </div>
      <div className="fixed inset-x-4 bottom-[calc(max(18px,env(safe-area-inset-bottom))+84px)] grid grid-cols-[minmax(0,1fr)] gap-2 wide:static wide:mt-0 wide:gap-3">
        <Credits className={`${CREDITS_PILL} pointer-events-auto wide:hidden`} />
        <div className="pointer-events-auto">
          {choice ? (
            <Sheet key={`${choice.kind} ${choice.id}`} label={NAMES[choice.kind]} onClose={close}>
              {(open) => <Chosen choice={choice} first={first} now={now} every={open} />}
            </Sheet>
          ) : (
            <Link
              ref={near}
              href="/nearby"
              className="glass glass-map flex min-h-[68px] items-center justify-between gap-3 px-[18px] py-3.5 text-ink no-underline wide:hidden"
            >
              <span>
                <b className="block font-semibold">Stops near you</b>
                <span className="text-[13.5px] text-mute">Tap to use your location</span>
              </span>
              <span className="font-semibold text-sm text-teal">Find stops</span>
            </Link>
          )}
        </div>
        <div className="hidden gap-3 wide:grid">
          <section
            aria-label="Kinds"
            className="glass overflow-x-auto p-2.5 [scrollbar-width:none]"
          >
            <Filters initial={counts} chipClass="flex-1" />
          </section>
          <div className="glass px-4 empty:hidden">
            <OnTimeBar initial={onTime} />
          </div>
          <LineStatuses layout="list" initial={lines} />
        </div>
      </div>
    </>
  );
}

function Chosen({
  choice: { kind, id },
  first,
  now,
  every,
}: {
  choice: Choice;
  first: FirstAnswer | null;
  now: number;
  every: boolean;
}) {
  const known = first?.id === id ? first : null;
  const rest = { id, now, every };
  if (kind === "vehicle")
    return (
      <VehicleCard {...rest} follow initial={known?.kind === kind ? known.answer : undefined} />
    );
  if (kind === "train")
    return <TrainCard {...rest} initial={known?.kind === kind ? known.answer : undefined} />;
  if (kind === "route")
    return <RouteCard {...rest} initial={known?.kind === kind ? known.answer : undefined} />;
  if (kind === "stop")
    return <StopCard {...rest} initial={known?.kind === kind ? known.answer : undefined} />;
  if (kind === "dock") return <DockCard id={id} />;
  if (kind === "road") return <RoadCard id={id} />;
  return <StationCard {...rest} initial={known?.kind === kind ? known.answer : undefined} />;
}
