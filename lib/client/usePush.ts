"use client";

import { useCallback, useEffect, useState } from "react";
import { Refused } from "./api";
import { type PushState, readPush } from "./push";

/** Whether this device gets notifications. Null until the browser has said. */
export function usePush() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let gone = false;
    const read = async () => {
      if (document.hidden) return;
      const found = await readPush().catch(() => null);
      if (!gone && found) setState(found);
    };
    read();
    // People come back from their settings.
    document.addEventListener("visibilitychange", read);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", read);
    };
  }, []);

  /** Does one thing at a time, and turns what goes wrong into words. */
  const run = useCallback(async (work: () => Promise<PushState>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      setState(await work());
      return true;
    } catch (reason) {
      setError(
        reason instanceof Refused
          ? reason.message
          : "This browser couldn't turn notifications on. Try again, or use another browser.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { state, busy, error, run };
}
