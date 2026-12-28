"use client";

import { useEffect, useState } from "react";
import { call, Refused } from "@/lib/client/api";
import type { SearchAnswer } from "@/lib/types";

interface Found {
  text: string;
  answer: SearchAnswer | null;
  error: string | null;
}

/** Searches a moment after the typing stops. The last results stay until the next ones arrive. */
export function useSearch(typed: string, first: { text: string; answer?: SearchAnswer }) {
  const text = typed.trim();
  const [found, setFound] = useState<Found>({
    text: first.answer ? first.text : "",
    answer: first.answer ?? null,
    error: null,
  });
  const done = found.text === text;

  useEffect(() => {
    if (!text || done) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const path = `/api/search?q=${encodeURIComponent(text)}`;
        const answer = await call<SearchAnswer>(path, { signal: stop.signal });
        if (!stop.signal.aborted) setFound({ text, answer, error: null });
      } catch (error) {
        if (stop.signal.aborted) return;
        const { message } = error instanceof Refused ? error : new Refused(0, {});
        setFound({ text, answer: null, error: message });
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [text, done]);

  return {
    answer: text ? found.answer : null,
    error: text && done ? found.error : null,
    busy: Boolean(text) && !done,
  };
}
