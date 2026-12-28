"use client";

import { useEffect } from "react";

/** Turns the sky red while a disrupted trip is on the screen. */
export function useMood(bad: boolean): void {
  useEffect(() => {
    if (!bad) return;
    document.documentElement.dataset.mood = "bad";
    return () => {
      delete document.documentElement.dataset.mood;
    };
  }, [bad]);
}
