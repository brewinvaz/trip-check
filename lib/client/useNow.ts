"use client";

import { useEffect, useState } from "react";

/** The time now, or null until the page has loaded, so the server and the browser draw the same thing. */
export function useNow(every = 10_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
