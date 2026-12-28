"use client";

import { useSyncExternalStore } from "react";

export interface SavedPlace {
  kind: "stop" | "station" | "route";
  id: string;
  name: string;
}

export const MOST_SAVED = 20;
const KEY = "trip-saved";
const KINDS = ["stop", "station", "route"];
const none: SavedPlace[] = [];

const isPlace = (value: unknown): value is SavedPlace => {
  const place = value as Partial<SavedPlace> | null;
  return (
    typeof place?.id === "string" &&
    typeof place.name === "string" &&
    KINDS.includes(place.kind ?? "")
  );
};

/** What was stored, without anything another version or a person's own edits left broken. */
export function parsePlaces(text: string | null): SavedPlace[] {
  try {
    const value: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(value) ? value.filter(isPlace).slice(0, MOST_SAVED) : none;
  } catch {
    return none;
  }
}

export const samePlace = (a: Pick<SavedPlace, "kind" | "id">, b: Pick<SavedPlace, "kind" | "id">) =>
  a.kind === b.kind && a.id === b.id;

/** Removes the place if it is there, and adds it to the end if it isn't. A full list stays as it is. */
export function togglePlace(places: SavedPlace[], place: SavedPlace): SavedPlace[] {
  if (places.some((other) => samePlace(other, place)))
    return places.filter((other) => !samePlace(other, place));
  return places.length < MOST_SAVED ? [...places, place] : places;
}

let places: SavedPlace[] | null = null;
const listeners = new Set<() => void>();

/** A browser can block storage. Saving then lasts until the page closes. */
function read(): SavedPlace[] {
  if (!places) {
    try {
      places = parsePlaces(localStorage.getItem(KEY));
    } catch {
      places = none;
    }
  }
  return places;
}

function change(next: SavedPlace[]) {
  places = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key !== KEY && event.key !== null) return;
  places = null;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Saved stops, stations and routes, oldest first. They are kept in this browser only. */
export function useSaved() {
  const saved = useSyncExternalStore(subscribe, read, () => none);
  return {
    saved,
    full: saved.length >= MOST_SAVED,
    has: (place: Pick<SavedPlace, "kind" | "id">) => saved.some((other) => samePlace(other, place)),
    toggle: (place: SavedPlace) => change(togglePlace(read(), place)),
  };
}
