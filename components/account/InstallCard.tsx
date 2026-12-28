"use client";

import { useSyncExternalStore } from "react";
import { Button, Card } from "@/components/ui";
import { isInstalled, isIPhone } from "@/lib/client/device";
import { canInstall, install, watchInstallOffer } from "@/lib/client/install";
import { InstallSteps } from "./InstallSteps";

type Way = "button" | "steps" | null;

const wayHere = (): Way => {
  if (canInstall()) return "button";
  return isIPhone() && !isInstalled() ? "steps" : null;
};

/** Shown only where installing works. It goes last on a screen, because the browser decides late. */
export function InstallCard() {
  const way = useSyncExternalStore<Way>(watchInstallOffer, wayHere, () => null);
  if (!way) return null;
  return (
    <Card className={`grid gap-3 ${way === "button" ? "opens" : ""}`}>
      <div>
        <h2 className="font-semibold">Install Trip Check</h2>
        <p className="text-mute text-sm">It opens full screen, from its own icon</p>
      </div>
      {way === "button" ? (
        <Button kind="quiet" onClick={install} className="opener active:scale-none!">
          Install
        </Button>
      ) : (
        <InstallSteps />
      )}
    </Card>
  );
}
