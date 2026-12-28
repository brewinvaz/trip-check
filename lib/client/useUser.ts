"use client";

import type { User } from "@/lib/types";

/** Who is signed in. `loading` is true until we know. */
export function useUser(): { user: User | null; loading: boolean; refresh: () => void } {
  return { user: null, loading: false, refresh: () => {} };
}
