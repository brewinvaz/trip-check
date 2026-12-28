"use client";

import { useCallback, useState } from "react";
import type { Direction } from "@/lib/types";

/** Keeps the direction in the address, so Back and Reload come back to the same one. */
export function useDirection(first: Direction) {
  const [direction, setDirection] = useState<Direction>(first);
  const choose = useCallback((next: Direction) => {
    setDirection(next);
    history.replaceState(null, "", next === 1 ? "?direction=1" : location.pathname);
  }, []);
  return [direction, choose] as const;
}
