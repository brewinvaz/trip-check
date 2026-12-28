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
  paintBar();
  window.dispatchEvent(new Event("trip-theme"));
}

/** The phone's own bar follows the device, so it has to be told about a choice made here. */
export function paintBar(): void {
  const color = getComputedStyle(document.documentElement).getPropertyValue("--ground").trim();
  const bar = document.querySelector('meta[name="theme-color"]') ?? document.createElement("meta");
  bar.setAttribute("name", "theme-color");
  bar.setAttribute("content", color);
  document.head.append(bar);
}
