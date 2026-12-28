"use client";

import { isInstalled, isIPhone } from "@/lib/client/device";
import type { PushState } from "@/lib/client/push";
import { InstallSteps } from "./InstallSteps";

const BLOCKED_PHONE = ["Open Settings, then Notifications", "Choose Trip Check", "Turn on Allow"];
const BLOCKED_BROWSER = [
  "Open the site settings, beside the address",
  "Set Notifications to Allow",
  "Come back to this page",
];

/** What to do when notifications can't be turned on with a tap. */
export function PushSteps({ state }: { state: PushState }) {
  if (state === "install")
    return <InstallSteps then="Open Trip Check from there, then come back." />;
  if (state === "unsupported")
    return (
      <p className="text-sm">
        This browser can't get notifications. Try Chrome, Edge, Firefox or Safari.
      </p>
    );
  if (state !== "blocked") return null;
  const steps = isIPhone() && isInstalled() ? BLOCKED_PHONE : BLOCKED_BROWSER;
  return (
    <div className="grid gap-1.5 text-sm">
      <p>Notifications from Trip Check are blocked. To allow them:</p>
      <ol className="grid list-decimal gap-1 pl-5">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </div>
  );
}
