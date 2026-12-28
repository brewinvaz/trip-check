import type { CommuteDraft } from "@/lib/client/builder";

const PREFIX = "trip-draft:";

interface Kept {
  draft: CommuteDraft;
  /** The person said that was all, so "Then?" isn't asked again. */
  finished: boolean;
}

/** Keeps a trip that isn't saved yet in this tab, so a reload or signing in again doesn't lose it. */
export function keepDraft(address: string, kept: Kept): void {
  try {
    sessionStorage.setItem(PREFIX + address, JSON.stringify(kept));
  } catch {
    // Private windows can refuse storage. The form works without it.
  }
}

export function keptDraft(address: string): Kept | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(PREFIX + address) ?? "null");
    return Array.isArray(kept?.draft?.steps) ? (kept as Kept) : null;
  } catch {
    return null;
  }
}

export function forgetDraft(address: string): void {
  try {
    sessionStorage.removeItem(PREFIX + address);
  } catch {
    // Nothing was kept.
  }
}
