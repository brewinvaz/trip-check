"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { hasMoved, middleAddress } from "@/lib/map/middle";
import type { LonLat, NearbyAnswer } from "@/lib/types";
import { useMapFocus } from "../map/focus";
import { mapView, useMapView } from "../map/middle";
import type { Modes } from "../search/results";
import { Button, ButtonLink, Card, Failed, PageHeader } from "../ui";
import { NearList } from "./NearList";
import { nearResults } from "./nearby";

/** Stops near a point on the map. The server is asked once for each look, never while the map moves. */
export function MiddleScreen({
  at,
  answer,
  modes,
}: {
  at: LonLat;
  answer: NearbyAnswer | undefined;
  modes: Modes;
}) {
  const router = useRouter();
  const [looking, look] = useTransition();
  // Someone who came from the map is looking at the right place already, so it stays still for them.
  const [start] = useState(() => (mapView() ? null : at));
  useMapFocus(start && { at: start });
  const view = useMapView();
  const moved = view !== null && hasMoved(at, view.center);
  const places = answer && nearResults(answer, modes);

  return (
    <>
      <PageHeader title="Near the middle of the map" back="/map" />
      <Card className="grid gap-3 p-5">
        <p>The closest stops and stations. Each walk is from the middle of the map.</p>
        <ButtonLink href="/map" kind="quiet" className="wide:hidden">
          Move the map
        </ButtonLink>
        <Button
          kind="quiet"
          className="hidden wide:inline-flex"
          disabled={!moved}
          busy={looking}
          onClick={() => view && look(() => router.replace(middleAddress(view.center)))}
        >
          {looking ? "Looking" : "Look here again"}
        </Button>
        <p className="hidden text-[13.5px] text-mute wide:block">
          Move the map to look somewhere else.
        </p>
      </Card>
      <p role="status" className="sr-only">
        {places && places.length > 0 && `Found ${places.length} places close by`}
      </p>
      {places ? (
        <NearList places={places} of="there" />
      ) : (
        <Failed
          error="We couldn't look for stops just now. Try again in a moment."
          onRetry={() => router.refresh()}
        />
      )}
    </>
  );
}
