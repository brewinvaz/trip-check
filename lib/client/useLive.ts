"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { call, Refused } from "./api";

export interface Loaded<T> {
  data: T | null;
  error: Refused | null;
  loading: boolean;
  refresh: () => void;
}

/** No answer, or one that says to try later. A 401 or a 404 is a real answer, so it counts at once. */
export const mightPass = (status: number) => status === 0 || status === 429 || status >= 500;

/**
 * Loads an answer, and again every `every` milliseconds while the page can be seen. Pass null to load
 * nothing. A failed refresh clears the old answer, because it might no longer be true.
 *
 * `initial` is the answer the server drew the page with, so the first paint is already complete.
 */
export function useLive<T>(path: string | null, every?: number, initial?: T | null): Loaded<T> {
  const [state, setState] = useState<{
    path: string | null;
    data: T | null;
    error: Refused | null;
  }>({ path: initial ? path : null, data: initial ?? null, error: null });
  const [turn, setTurn] = useState(0);
  const failures = useRef(0);
  const refresh = useCallback(() => setTurn((n) => n + 1), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `turn` is how refresh() asks for a new load
  useEffect(() => {
    if (!path) return;
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      try {
        const data = await call<T>(path, { signal: stop.signal });
        failures.current = 0;
        if (!stop.signal.aborted) setState({ path, data, error: null });
      } catch (error) {
        if (stop.signal.aborted) return;
        failures.current += 1;
        // One lost request is often just a tunnel, so the second one clears the screen.
        const refused = error instanceof Refused ? error : new Refused(0, {});
        setState((old) =>
          mightPass(refused.status) && failures.current < 2 && old.path === path && old.data
            ? old
            : { path, data: null, error: refused },
        );
      }
      if (every && !stop.signal.aborted) timer = setTimeout(load, every);
    };
    const seen = () => {
      if (!document.hidden) load();
    };
    load();
    document.addEventListener("visibilitychange", seen);
    return () => {
      stop.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [path, every, turn]);

  const current = state.path === path;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: Boolean(path) && !(current && (state.data || state.error)),
    refresh,
  };
}
