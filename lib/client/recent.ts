"use client";

const KEY = "trip-searches";
const MOST = 5;

/** The newest first, each once, however it was typed. */
export function addRecent(searches: string[], text: string): string[] {
  const words = text.trim();
  if (!words) return searches;
  const others = searches.filter((other) => other.toLowerCase() !== words.toLowerCase());
  return [words, ...others].slice(0, MOST);
}

/** The last few searches, kept in this browser. None when it blocks storage. */
export function readRecent(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((text) => typeof text === "string").slice(0, MOST)
      : [];
  } catch {
    return [];
  }
}

export function writeRecent(searches: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(searches));
  } catch {}
}
