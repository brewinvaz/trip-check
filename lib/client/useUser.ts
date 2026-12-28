"use client";

import type { User } from "@/lib/types";
import { useLive } from "./useLive";

/** Who is signed in. `loading` is true until we know. A page the server draws can use pageUser() instead. */
export function useUser(): { user: User | null; loading: boolean; refresh: () => void } {
  const { data, loading, refresh } = useLive<{ user: User | null }>("/api/me");
  return { user: data?.user ?? null, loading, refresh };
}
