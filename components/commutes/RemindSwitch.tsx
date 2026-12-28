"use client";

import Link from "next/link";
import { Switch } from "@/components/ui";
import { usePush } from "@/lib/client/usePush";

const NAME = "Tell me when to leave";

/** Off until someone turns it on, for each commute. It needs a device that gets notifications. */
export function RemindSwitch({
  on,
  onChange,
  busy,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  busy?: boolean;
}) {
  const { state } = usePush();
  const deaf = on && state !== null && state !== "on";
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="font-medium">{NAME}</h2>
        <p className="text-mute text-sm">
          {deaf ? (
            <>
              Notifications are off here.{" "}
              <Link
                href="/notifications"
                className="-my-3 inline-block py-3 font-semibold text-teal no-underline"
              >
                Turn on
              </Link>
            </>
          ) : (
            "10 minutes before, on its days"
          )}
        </p>
      </div>
      <Switch on={on} label={NAME} onChange={onChange} disabled={busy} />
    </div>
  );
}
