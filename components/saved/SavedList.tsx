"use client";

import { useState } from "react";
import { useSaved } from "@/lib/client/saved";
import { useNow } from "@/lib/client/useNow";
import { Card, TextButton } from "../ui";
import { SavedRow } from "./SavedRow";

const SHOWN = 4;

/** Saved stops, stations and routes, with what is coming next. Nothing when there are none. */
export function SavedList() {
  const { saved } = useSaved();
  const now = useNow();
  const [all, setAll] = useState(false);
  if (saved.length === 0 || now === null) return null;
  const extra = saved.length - SHOWN;
  return (
    <Card className="pt-3 pb-1.5">
      <h2 className="font-semibold text-[16px]">Saved</h2>
      <ul className="list-none divide-y divide-line p-0">
        {saved.slice(0, all ? undefined : SHOWN).map((place) => (
          <li key={`${place.kind}:${place.id}`}>
            <SavedRow place={place} now={now} />
          </li>
        ))}
      </ul>
      {extra > 0 && (
        <TextButton onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show ${extra} more`}
        </TextButton>
      )}
    </Card>
  );
}
