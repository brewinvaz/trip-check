import type { CommuteDraft } from "@/lib/client/builder";

const PREFIX = "trip-draft:";

/** Keeps a trip that isn't saved yet in this tab, so a reload or signing in again doesn't lose it. */
export function keepDraft(address: string, draft: CommuteDraft): void {
  try {
    sessionStorage.setItem(PREFIX + address, JSON.stringify(draft));
  } catch {
    // Private windows can refuse storage. The form works without it.
  }
}

export function keptDraft(address: string): CommuteDraft | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(PREFIX + address) ?? "null");
    return Array.isArray(kept?.steps) && Array.isArray(kept.days) ? (kept as CommuteDraft) : null;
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
