"use client";

import { useEffect, useState } from "react";

/** Keeps the screen on while the board is open, where the browser allows it. True while it does. */
export function useAwake(): boolean {
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let left = false;

    // The browser lets go whenever the page is hidden, and some wait for a first tap.
    const hold = async () => {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        const held = await navigator.wakeLock.request("screen");
        if (left) return void held.release();
        lock = held;
        setAwake(true);
        held.addEventListener("release", () => setAwake(false));
      } catch {
        setAwake(false);
      }
    };

    hold();
    document.addEventListener("visibilitychange", hold);
    document.addEventListener("pointerdown", hold);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", hold);
      document.removeEventListener("pointerdown", hold);
      lock?.release();
    };
  }, []);

  return awake;
}
