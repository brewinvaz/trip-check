"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Button, Input, LineDot, Note } from "@/components/ui";
import { call, Refused } from "@/lib/client/api";
import type { RideDraft } from "@/lib/client/builder";
import { awayText } from "@/lib/client/words";
import type { NearbyAnswer, SearchAnswer, Station, Stop } from "@/lib/types";
import { Choice, Choices } from "./Question";

const TYPING_PAUSE = 130;
type Pick = NonNullable<RideDraft["place"]>;
type SmallStation = { id: Station["id"]; name: string; lineIds: string[] };

interface Found {
  stations: { station: SmallStation; metres?: number }[];
  stops: { stop: Stop; metres?: number }[];
}

export const stationName = (name: string) => (/station$/i.test(name) ? name : `${name} Station`);

/** Search as someone types. The last answer stays until the next one, so the list doesn't flash. */
function useSearch(text: string) {
  const [answer, setAnswer] = useState<{ text: string; found?: Found; error?: string } | null>(
    null,
  );
  useEffect(() => {
    if (!text) {
      setAnswer(null);
      return;
    }
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { stations, stops } = await call<SearchAnswer>(
          `/api/search?q=${encodeURIComponent(text)}`,
          { signal: stop.signal },
        );
        const found = {
          stations: stations.map((station) => ({ station })),
          stops: stops.map((one) => ({ stop: one })),
        };
        setAnswer({ text, found });
      } catch (error) {
        if (error instanceof Refused) setAnswer({ text, error: error.message });
      }
    }, TYPING_PAUSE);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [text]);
  return answer;
}

const here = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) reject(new Error("no location"));
    else
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 15_000,
      });
  });

/** Looks around someone, only after a tap. */
function useNearby() {
  const [state, setState] = useState<{ busy?: boolean; found?: Found; error?: string }>({});
  const find = async () => {
    setState({ busy: true });
    try {
      const { coords } = await here();
      const found = await call<NearbyAnswer>("/api/nearby", {
        body: { lat: coords.latitude, lon: coords.longitude },
      });
      const none = found.stations.length + found.stops.length === 0;
      setState(none ? { error: "No stops are close to you. Search for one instead." } : { found });
    } catch (error) {
      const refused = (error as GeolocationPositionError).code === 1;
      setState({
        error:
          error instanceof Refused
            ? error.message
            : refused
              ? "Location is off for this site. Turn it on in your browser, or search instead."
              : "We couldn't tell where you are. Search for your stop instead.",
      });
    }
  };
  return { ...state, find };
}

/** "Where do you get on?": search for a stop or station, or pick one that is close. */
export function PlacePicker({ onPick }: { onPick: (place: Pick) => void }) {
  const [text, setText] = useState("");
  const answer = useSearch(text.trim());
  const nearby = useNearby();
  const list = useRef<HTMLDivElement>(null);
  const found = text.trim() ? answer?.found : nearby.found;
  const nothing = answer?.found && found?.stations.length === 0 && found.stops.length === 0;

  const onKeyDown = (event: KeyboardEvent) => {
    const first = list.current?.querySelector("button");
    if (event.key === "ArrowDown") {
      event.preventDefault();
      first?.focus();
    } else if (event.key === "Enter") {
      // Enter would save the whole form.
      event.preventDefault();
      if (answer?.text === text.trim()) first?.click();
    }
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <Input
        type="search"
        value={text}
        aria-label="Stop or station"
        placeholder="Stop, station or pole number"
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <div ref={list} aria-live="polite" className="empty:hidden">
        {answer?.error && text.trim() && (
          <Note title="We can't search right now">{answer.error}</Note>
        )}
        {nothing && (
          <p className="px-1 text-mute">
            Nothing matches "{answer.text}". Check the spelling, or try the number on the pole.
          </p>
        )}
        {found && !nothing && <Places found={found} onPick={onPick} />}
      </div>
      {nearby.error && !text.trim() && <Note>{nearby.error}</Note>}
      {!found && !text.trim() && (
        <Button kind="quiet" busy={nearby.busy} onClick={nearby.find}>
          <Icon name="locate" size={18} />
          {nearby.busy ? "Finding you" : "Use my location"}
        </Button>
      )}
    </div>
  );
}

/** Places near someone come closest first. A search has no distances, so its order stays. */
function Places({ found, onPick }: { found: Found; onPick: (place: Pick) => void }) {
  const rows = [
    ...found.stations.map(({ station, metres }) => ({
      place: { kind: "station" as const, id: station.id, name: stationName(station.name) },
      metres,
      about: [] as string[],
      lineIds: station.lineIds,
    })),
    ...found.stops.map(({ stop, metres }) => ({
      place: { kind: "stop" as const, id: stop.id, name: stop.name },
      metres,
      about: [`Stop ${stop.id}`, stop.routeIds.join(", ")],
      lineIds: [] as string[],
    })),
  ].sort((a, b) => (a.metres ?? 0) - (b.metres ?? 0));
  return (
    <Choices label="Stops and stations">
      {rows.map(({ place, metres, about, lineIds }) => {
        const small = [metres === undefined ? "" : awayText(metres), ...about].filter(Boolean);
        return (
          <Choice key={`${place.kind}:${place.id}`} onClick={() => onPick(place)}>
            <span className="min-w-0 flex-1">
              {place.name}
              {small.length > 0 && (
                <small className="block font-normal text-[13.5px] text-mute">
                  {small.join(" · ")}
                </small>
              )}
            </span>
            <span className="flex gap-1 empty:hidden">
              {lineIds.map((id) => (
                <LineDot key={id} id={id} size={26} />
              ))}
            </span>
          </Choice>
        );
      })}
    </Choices>
  );
}
