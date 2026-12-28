"use client";

import { Card, TextLink } from "@/components/ui";
import { usePush } from "@/lib/client/usePush";
import { atToronto, clock, minutesOf, shortClock, toronto } from "@/lib/time";

/** "7:00 to 9:00 am", from an hour before the start. */
function watchedHours(start: string, end: string): string {
  const { date } = toronto();
  const from = clock(atToronto(date, minutesOf(start) - 60));
  const to = clock(atToronto(date, minutesOf(end)));
  return `${from.slice(-2) === to.slice(-2) ? shortClock(atToronto(date, minutesOf(start) - 60)) : from} to ${to}`;
}

/** "Notifications are on" or "off", with a way to change it. Pass the commute's times to show its hours. */
export function NotificationsRow({ start, end }: { start?: string; end?: string }) {
  const { state } = usePush();
  const on = state === "on";
  return (
    <Card className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="font-medium">
          {state === null ? "Notifications" : `Notifications are ${on ? "on" : "off"}`}
        </h2>
        <p className="text-mute text-sm">
          {start && end
            ? `${on ? "This commute is watched" : "We can watch this commute"} from ${watchedHours(start, end)}`
            : "Each disruption on this commute, once"}
        </p>
      </div>
      <TextLink href="/notifications">{on || state === null ? "Change" : "Turn on"}</TextLink>
    </Card>
  );
}
