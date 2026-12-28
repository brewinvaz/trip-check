"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { pill } from "./places/pill";

/** Opens the phone's own share sheet, or copies the address where there isn't one. */
export function ShareButton({ title }: { title: string }) {
  const [note, setNote] = useState<"Copied" | "Couldn't copy" | null>(null);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(timer);
  }, [note]);

  async function share() {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      // Closing the share sheet is an answer too, so nothing is said about it.
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Copied");
    } catch {
      setNote("Couldn't copy");
    }
  }

  return (
    <button type="button" onClick={share} className={pill}>
      <Icon name={note === "Copied" ? "tick" : "share"} size={17} />
      <span aria-live="polite">{note ?? "Share"}</span>
    </button>
  );
}
