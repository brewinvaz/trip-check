"use client";

import { Icon } from "../Icon";
import type { Modes } from "../search/results";
import { Button, ButtonLink, Card, Loading, PageHeader } from "../ui";
import { NearList } from "./NearList";
import { nearResults } from "./nearby";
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
      {state.step === "found" && <NearList places={places} of="you" />}
    </>
  );
}
