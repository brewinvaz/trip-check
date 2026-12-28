"use client";

/** What Chrome and Edge send when the app can be installed. TypeScript doesn't know it. */
interface InstallOffer extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

const CHANGED = "trip-install";
let offer: InstallOffer | null = null;

function keep(next: InstallOffer | null): void {
  offer = next;
  window.dispatchEvent(new Event(CHANGED));
}

/** The browser offers once, early, and maybe on another screen. So keep the offer until You shows the button. */
export function catchInstallOffer(): void {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    keep(event as InstallOffer);
  });
  window.addEventListener("appinstalled", () => keep(null));
}

export function watchInstallOffer(changed: () => void): () => void {
  window.addEventListener(CHANGED, changed);
  return () => window.removeEventListener(CHANGED, changed);
}

export const canInstall = (): boolean => offer !== null;

/** An offer works once. The browser makes a new one if they say no. */
export async function install(): Promise<void> {
  const current = offer;
  keep(null);
  await current?.prompt();
}
