/** Where to go after signing in. A link from outside can't send people to another site. */
export function ownPath(value: unknown, otherwise = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return otherwise;
  try {
    const base = "http://here.invalid";
    const url = new URL(value, base);
    return url.origin === base && !url.pathname.startsWith("/api/")
      ? url.pathname + url.search + url.hash
      : otherwise;
  } catch {
    return otherwise;
  }
}
