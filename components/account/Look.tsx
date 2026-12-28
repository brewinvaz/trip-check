"use client";

import { useSyncExternalStore } from "react";
import { Card, Segments } from "@/components/ui";
import { savedTheme, setTheme, type Theme } from "@/lib/client/theme";

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function watch(changed: () => void): () => void {
  window.addEventListener("trip-theme", changed);
  return () => window.removeEventListener("trip-theme", changed);
}

/** The choice lives in the browser, so the server draws the three choices with none picked. */
export function Look() {
  const theme = useSyncExternalStore<Theme | "">(watch, savedTheme, () => "");
  return (
    <Card className="grid gap-3">
      <div>
        <h2 className="font-semibold">Look</h2>
        <p className="text-mute text-sm">Auto follows your device</p>
      </div>
      <Segments
        label="Look"
        value={theme}
        options={OPTIONS}
        onChange={(value) => value && setTheme(value)}
      />
    </Card>
  );
}
