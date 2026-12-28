"use client";

/** iPads say they are Macs, but no Mac has a touch screen. */
export const isIPhone = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Open from the Home Screen, not in a browser tab. */
export const isInstalled = (): boolean => matchMedia("(display-mode: standalone)").matches;
