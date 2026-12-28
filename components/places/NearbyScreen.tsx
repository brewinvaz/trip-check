"use client";

import Link from "next/link";
import { Icon } from "../Icon";
import { ResultRow } from "../search/ResultRow";
import type { Modes } from "../search/results";
import { Button, ButtonLink, Card, Empty, Loading, PageHeader } from "../ui";
import { nearResults, walkMinutes } from "./nearby";
import { useNearby } from "./useNearby";

const WORDS = {
  idle: "Use my location",
  finding: "Finding you",
  failed: "Try again",
  found: "Look again",
};

export function NearbyScreen({ modes }: { modes: Modes }) {
  const { state, find } = useNearby();
  const places = state.step === "found" ? nearResults(state.answer, modes) : [];
  return (
    <>
      <PageHeader title="Near you" back="/map" />
      <Card className="grid gap-3 p-5">
        <p>See the closest stops and stations, and how long the walk is.</p>
        {state.step === "failed" && (
          <p role="alert" className="warn px-4 py-3 text-sm">
            {state.error}
          </p>
        )}
        <Button onClick={find} busy={state.step === "finding"}>
          <Icon name="locate" size={19} />
          {WORDS[state.step]}
        </Button>
        {state.step === "failed" && (
          <ButtonLink href="/search" kind="quiet">
            Search for a stop
          </ButtonLink>
        )}
        <p className="text-[13.5px] text-mute">Your location is sent once and never kept.</p>
      </Card>
      <p role="status" className="sr-only">
        {places.length > 0 && `Found ${places.length} places close by`}
      </p>
      {state.step === "finding" && <Loading rows={5} />}
      {state.step === "found" && places.length === 0 && (
        <Empty title="No TTC stops within a walk of you">
          <p>
            You may be outside Toronto, where the TTC doesn't run. Search for a stop to see its
            times from anywhere.
          </p>
          <ButtonLink href="/search" kind="quiet" className="mt-3">
            Search for a stop
          </ButtonLink>
        </Empty>
      )}
      {places.length > 0 && (
        <Card className="py-1.5">
          <h2 className="sr-only">Closest first</h2>
          <ul className="list-none divide-y divide-line p-0">
            {places.map((place) => (
              <li key={place.href}>
                <Link href={place.href} className="block text-ink no-underline">
                  <ResultRow result={place} end={<Walk metres={place.metres} />} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function Walk({ metres }: { metres: number }) {
  return (
    <span className="flex flex-none items-baseline gap-1 tabular-nums">
      <Icon name="walk" size={18} className="self-center text-mute" />
      <span className="sr-only">Walk </span>
      <b className="font-semibold text-[19px]">{walkMinutes(metres)}</b>
      <span className="text-mute text-sm">min</span>
    </span>
  );
}
