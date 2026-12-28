"use client";

export type Theme = "system" | "light" | "dark";
const KEY = "trip-theme";

export function savedTheme(): Theme {
  const saved = localStorage.getItem(KEY);
  return saved === "light" || saved === "dark" ? saved : "system";
}

export function setTheme(theme: Theme): void {
  if (theme === "system") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, theme);
  paint();
}

/** Puts the theme and the part of the day on <html>. The same steps run in a script before the first paint. */
export function paint(): void {
  const saved = savedTheme();
  const dark =
    saved === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : saved === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  window.dispatchEvent(new Event("trip-theme"));
}
