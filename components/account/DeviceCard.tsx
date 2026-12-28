"use client";

import { useState } from "react";
import { Button, ButtonLink, Card, Switch } from "@/components/ui";
import { type PushState, sendTestPush, turnOffPush, turnOnPush } from "@/lib/client/push";
import { usePush } from "@/lib/client/usePush";
import { PushSteps } from "./PushSteps";

const DETAIL: Record<PushState, string> = {
  on: "On. Each disruption on your commutes, once",
  off: "Off. Each disruption on your commutes, once",
  blocked: "Blocked in your settings",
  install: "Add the app to your Home Screen first",
  unsupported: "This browser can't get them",
};

/** The switch for this device. The card keeps its height while the browser is asked. */
export function DeviceCard({ steps = false }: { steps?: boolean }) {
  const { state, busy, error, run } = usePush();
  const [tested, setTested] = useState(false);
  const on = state === "on";
  const stuck = state !== null && !on && state !== "off";

  const change = (next: boolean) => {
    setTested(false);
    run(next ? turnOnPush : turnOffPush);
  };
  const test = async () => setTested(await run(sendTestPush));

  return (
    <Card className="grid gap-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Notifications on this device</h2>
          <p className="text-mute text-sm">{state ? DETAIL[state] : "Checking this device"}</p>
        </div>
        <Switch
          on={on}
          label="Notifications on this device"
          disabled={busy || state === null || stuck}
          onChange={change}
        />
      </div>
      {!stuck && (
        <Button kind="quiet" disabled={!on} busy={busy} onClick={test}>
          Send a test
        </Button>
      )}
      {stuck && !steps && (
        <ButtonLink kind="quiet" href="/notifications">
          What to do
        </ButtonLink>
      )}
      {stuck && steps && <PushSteps state={state} />}
      {error && (
        <p role="alert" className="font-medium text-bad text-sm">
          {error}
        </p>
      )}
      <p role="status" className="text-mute text-sm empty:hidden">
        {tested && on ? "Sent. It should show up in a few seconds." : ""}
      </p>
    </Card>
  );
}
