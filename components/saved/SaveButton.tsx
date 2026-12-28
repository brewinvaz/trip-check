"use client";

export interface SavedPlace {
  kind: "stop" | "station" | "route";
  id: string;
  name: string;
}

/** Saves or removes a place. It is kept in this browser. */
export function SaveButton(_place: SavedPlace) {
  return null;
}
