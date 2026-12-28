"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "@/components/Icon";
import { Button, Input, Note, TextButton } from "@/components/ui";
import { dayFirst, optionFor, type RideDraft } from "@/lib/client/builder";
import { routeWord, shortTowards } from "@/lib/client/words";
import type { RideOption } from "@/lib/types";
import { PlacePicker, stationName } from "./PlacePicker";
import { Choice, Choices, Question } from "./Question";
import { RideMark } from "./RideMark";
import { useRides } from "./useRides";

/** Lists longer than this get a box to narrow them. */
const LONG = 8;

/** One ride, one question at a time. What has been answered stays above, each with its own Change. */
export function RideEditor({
  ride,
  onChange,
  onDone,
}: {
  ride: RideDraft;
  onChange: (ride: RideDraft) => void;
  onDone: (ride: RideDraft) => void;
}) {
  const { rides, error, refresh } = useRides(ride.place);
  const chosen = optionFor(rides, ride);
  const gone = error?.status === 404;
  const restart = () => onChange({ ...ride, place: null, route: null, toId: "" });

  if (!ride.place || gone)
    return (
      <Question key="place" text="Where do you get on?">
        {gone && (
          <Note title="Your stop isn't in the timetable any more">Choose another one near it.</Note>
        )}
        <PlacePicker onPick={(place) => onChange({ ...ride, place, route: null, toId: "" })} />
      </Question>
    );
  if (error)
    return (
      <div className="grid gap-2">
        <Note title="We can't load what leaves from here">{error.message}</Note>
        <Button kind="quiet" onClick={refresh}>
          Try again
        </Button>
      </div>
    );

  const from = (
    <Answer label="Get on at" what="where you get on" onChange={restart}>
      {rides || ride.place.name ? placeName(ride.place, rides) : "Loading"}
    </Answer>
  );
  if (!rides)
    return (
      <>
        {from}
        <div role="status" aria-label="Loading what leaves from here" className="grid gap-1.5">
          <span className="shimmer h-12" />
          <span className="shimmer h-12" />
          <span className="shimmer h-12" />
        </div>
      </>
    );
  if (!chosen)
    return (
      <>
        {from}
        <Question key="route" text="What do you take?">
          {rides.length === 0 && (
            <Note title="Nothing leaves from here">Change where you get on.</Note>
          )}
          <Choices label="Routes from here">
            {dayFirst(rides).map((option) => (
              <RideChoice
                key={`${option.routeId} ${option.directionId} ${option.towards} ${option.fromId}`}
                option={option}
                twice={rides.some(
                  (other) =>
                    other !== option &&
                    other.routeId === option.routeId &&
                    other.towards === option.towards,
                )}
                onPick={() => {
                  const { routeId, mode, directionId, fromId } = option;
                  const route = { routeId, mode, directionId, fromId };
                  onChange({ ...ride, route, toId: "" });
                }}
              />
            ))}
          </Choices>
        </Question>
      </>
    );
  return (
    <>
      {from}
      <Answer
        label="Take"
        what="what you take"
        onChange={() => onChange({ ...ride, route: null, toId: "" })}
      >
        {routeWord(chosen)} towards {shortTowards(chosen.towards)}
      </Answer>
      <Question key="off" text="Where do you get off?">
        <StopChoice
          option={chosen}
          current={ride.toId}
          onPick={(toId) => onDone({ ...ride, toId })}
        />
      </Question>
    </>
  );
}

function placeName(place: NonNullable<RideDraft["place"]>, rides: RideOption[] | null): string {
  if (place.name) return place.name;
  const name = rides?.find(({ fromId }) => fromId === place.id)?.fromName;
  if (place.kind === "station") return name ? stationName(name) : "This station";
  return name ?? "This stop";
}

function Answer({
  label,
  what,
  onChange,
  children,
}: {
  label: string;
  what: string;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[13.5px] text-mute">{label}</p>
        <p className="font-semibold">{children}</p>
      </div>
      <TextButton onClick={onChange} aria-label={`Change ${what}`}>
        Change
      </TextButton>
    </div>
  );
}

function RideChoice({
  option,
  twice,
  onPick,
}: {
  option: RideOption;
  /** The same route leaves from two stops of a station, so say which one. */
  twice: boolean;
  onPick: () => void;
}) {
  return (
    <Choice onClick={onPick}>
      <span aria-hidden="true" className="flex min-w-[34px] justify-center">
        <RideMark {...option} />
      </span>
      <span className="min-w-0 flex-1">
        {routeWord(option)} towards {shortTowards(option.towards)}
        {twice && (
          <small className="block font-normal text-[13.5px] text-mute">
            From {option.fromName}
          </small>
        )}
      </span>
    </Choice>
  );
}

function StopChoice({
  option,
  current,
  onPick,
}: {
  option: RideOption;
  current: string;
  onPick: (toId: string) => void;
}) {
  const [text, setText] = useState("");
  const wanted = text.trim().toLowerCase();
  const stops = option.to.filter(
    ({ id, name }) => !wanted || name.toLowerCase().includes(wanted) || id.startsWith(wanted),
  );
  const kind = option.mode === "subway" ? "station" : "stop";
  return (
    <>
      {option.to.length > LONG && (
        <Input
          type="search"
          value={text}
          aria-label={`Find a ${kind} on this list`}
          placeholder={`Find a ${kind}`}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (wanted && stops[0]) onPick(stops[0].id);
          }}
        />
      )}
      {stops.length === 0 ? (
        <p className="px-1 text-mute">No later {kind} matches that.</p>
      ) : (
        <Choices label={`Later ${kind}s`}>
          {stops.map(({ id, name, place }) => (
            <Choice
              key={id}
              aria-current={id === current || undefined}
              onClick={() => onPick(id)}
              className={id === current ? "picked" : ""}
            >
              <span className="min-w-0 flex-1">{name}</span>
              {kind === "stop" && place.kind === "station" && !/station/i.test(name) && (
                <span className="flex-none font-normal text-[13.5px] text-mute">At a station</span>
              )}
              {id === current && <Icon name="tick" size={18} />}
            </Choice>
          ))}
        </Choices>
      )}
    </>
  );
}
