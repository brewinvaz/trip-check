"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { addRecent, readRecent, writeRecent } from "@/lib/client/recent";
import type { SearchAnswer } from "@/lib/types";
import { Arrow } from "../Arrow";
import { Icon } from "../Icon";
import { Card, Empty, Failed, Input, Loading, PageHeader, TextButton } from "../ui";
import { ResultRow } from "./ResultRow";
import { type Modes, moveTo, type Result, resultsOf } from "./results";
import { useSearch } from "./useSearch";

const GROUPS = [
  { kind: "route", name: "Routes" },
  { kind: "station", name: "Stations" },
  { kind: "stop", name: "Stops" },
] as const;

export function SearchScreen({
  text: first,
  answer: initial,
  modes,
}: {
  text: string;
  answer?: SearchAnswer;
  modes: Modes;
}) {
  const router = useRouter();
  // After Back, this screen is drawn again from its first visit, and only the address is up to date.
  const [text, setText] = useState(useSearchParams().get("q") ?? first);
  const [at, setAt] = useState(-1);
  const field = useRef<HTMLInputElement>(null);
  const [eager, setEager] = useState(false);
  const { answer, error, busy } = useSearch(text, { text: first.trim(), answer: initial });
  const results = answer ? resultsOf(answer, modes) : [];
  const chosen = results[at];

  // The address keeps the search, so that Back returns to its results.
  useEffect(() => {
    const words = text.trim();
    const url = words ? `/search?q=${encodeURIComponent(words)}` : "/search";
    if (url !== location.pathname + location.search) history.replaceState(null, "", url);
  }, [text]);

  const remember = () => writeRecent(addRecent(readRecent(), text));

  function open(result: Result) {
    remember();
    router.push(result.href);
  }

  // Enter can come before the results do. It then opens the first one when they arrive.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only new results or Enter should open one
  useEffect(() => {
    if (!eager || busy) return;
    setEager(false);
    if (results[0]) open(results[0]);
  }, [eager, busy]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = moveTo(event.key, at, results.length);
      setAt(next);
      document.getElementById(`result-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Escape") {
      setText("");
      setAt(-1);
    }
  }

  return (
    <>
      <PageHeader title="Search" back="/routes" />
      <form
        action="/search"
        className="relative"
        onSubmit={(event) => {
          event.preventDefault();
          if (chosen) open(chosen);
          else setEager(true);
        }}
      >
        <Icon name="search" className="absolute top-3.5 left-4 z-10 text-mute" />
        <Input
          ref={field}
          name="q"
          type="search"
          role="combobox"
          aria-label="Search a route, stop or station"
          aria-expanded={results.length > 0}
          aria-controls="results"
          aria-autocomplete="list"
          aria-activedescendant={chosen ? `result-${at}` : undefined}
          placeholder="Route, stop or station"
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="search"
          maxLength={60}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setAt(-1);
            setEager(false);
          }}
          onKeyDown={onKeyDown}
          className="glass min-h-[52px] pr-4 pl-12"
        />
      </form>
      {error && <Failed error={error} />}
      {busy && !answer && <Loading rows={4} />}
      {answer && results.length === 0 && !busy && (
        <Empty title={`Nothing matches "${text.trim()}"`}>
          Try a route number, a street name, or the number on the stop's pole.
        </Empty>
      )}
      {results.length > 0 && <Results results={results} at={at} onOpen={remember} />}
      {!text.trim() && (
        <Recent
          onPick={(words) => {
            setText(words);
            field.current?.focus();
          }}
        />
      )}
    </>
  );
}

function Results({ results, at, onOpen }: { results: Result[]; at: number; onOpen: () => void }) {
  return (
    <div id="results" role="listbox" aria-label="Results" className="grid gap-3">
      {GROUPS.map(({ kind, name }) => {
        const found = results
          .map((result, index) => ({ result, index }))
          .filter(({ result }) => result.kind === kind);
        if (found.length === 0) return null;
        return (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be part of a listbox
          <div key={kind} role="group" aria-label={name} className="glass px-2 pt-3 pb-1.5">
            <div aria-hidden="true" className="px-2 font-semibold text-[15px]">
              {name}
            </div>
            <div className="divide-y divide-line">
              {found.map(({ result, index }) => (
                <Link
                  key={result.id}
                  id={`result-${index}`}
                  role="option"
                  aria-selected={index === at}
                  href={result.href}
                  onClick={onOpen}
                  className={`opens block rounded-xl px-2 text-ink no-underline ${index === at ? "picked" : ""}`}
                >
                  <ResultRow result={result} />
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Known only in the browser, and last on the screen, so that nothing moves when it appears. */
function Recent({ onPick }: { onPick: (text: string) => void }) {
  const [searches, setSearches] = useState<string[]>([]);
  useEffect(() => setSearches(readRecent()), []);
  return (
    <Card className="grid gap-1">
      {searches.length === 0 ? (
        <p className="text-mute">
          Try "504", "Spadina", "Union", or the number on the stop's pole.
        </p>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-[15px]">Recent searches</h2>
            <TextButton
              onClick={() => {
                writeRecent([]);
                setSearches([]);
                onPick("");
              }}
            >
              Clear
            </TextButton>
          </div>
          <ul className="list-none divide-y divide-line p-0">
            {searches.map((text) => (
              <li key={text}>
                <button
                  type="button"
                  onClick={() => onPick(text)}
                  className="opens -mx-2 flex min-h-12 w-[calc(100%+16px)] items-center gap-3 rounded-xl px-2 text-left"
                >
                  <Icon name="clock" size={18} className="text-mute" />
                  <span className="min-w-0 flex-1 truncate">{text}</span>
                  <Arrow />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
