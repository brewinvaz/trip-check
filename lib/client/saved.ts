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

/** The list with the place, or without it. A full list takes no more. */
export function changePlace(places: SavedPlace[], place: SavedPlace, keep: boolean): SavedPlace[] {
  const there = places.some((other) => samePlace(other, place));
  if (there === keep || (keep && places.length >= MOST_SAVED)) return places;
  return keep ? [...places, place] : places.filter((other) => !samePlace(other, place));
}

let places: SavedPlace[] = none;
let text: string | null = null;
let blocked = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/**
 * What is stored now, since another tab may have changed it. The same list comes back until it changes.
 * A browser can block storage. Saving then lasts until the page closes.
 */
export function readSaved(): SavedPlace[] {
  if (blocked) return places;
  try {
    const stored = localStorage.getItem(KEY);
    if (stored !== text) {
      text = stored;
      places = parsePlaces(stored);
    }
  } catch {}
  return places;
}

/** Saves or removes one place, and leaves whatever another tab saved. */
export function keepPlace(place: SavedPlace, keep: boolean) {
  places = changePlace(readSaved(), place, keep);
  text = JSON.stringify(places);
  try {
    localStorage.setItem(KEY, text);
    blocked = false;
  } catch {
    blocked = true;
  }
  tell();
}

function onStorage(event: StorageEvent) {
  if (event.key === KEY || event.key === null) tell();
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
  const saved = useSyncExternalStore(subscribe, readSaved, () => none);
  const has = (place: Pick<SavedPlace, "kind" | "id">) =>
    saved.some((other) => samePlace(other, place));
  return {
    saved,
    full: saved.length >= MOST_SAVED,
    has,
    // What the person sees decides, so a tap on "Save" never removes what another tab just saved.
    toggle: (place: SavedPlace) => keepPlace(place, !has(place)),
  };
}
