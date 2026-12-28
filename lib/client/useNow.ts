"use client";

import { useEffect, useState } from "react";

/**
 * The time now. Pass the time the server drew the page at, so both draw the same thing. Without it, this
 * is null until the page has loaded.
 */
export function useNow(every: number, drawnAt: number): number;
export function useNow(every?: number): number | null;
export function useNow(every = 10_000, drawnAt: number | null = null): number | null {
  const [now, setNow] = useState(drawnAt);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
