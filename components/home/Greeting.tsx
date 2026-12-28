import { Status } from "@/components/ui";
import { greeting } from "@/lib/client/words";
import { clock, dayName } from "@/lib/time";

/** Sits on the skyline, as tall as the CN Tower needs. */
export function Greeting({ now, live }: { now: number; live: boolean }) {
  return (
    <header className="h-[142px] px-2 pt-7 wide:h-[104px] wide:pt-0">
      <h1 className="font-semibold text-[26px] leading-tight tracking-[-.025em]">
        {greeting(now)}
      </h1>
      <p className="text-[13.5px] text-mute dark:text-[#d5dcf0]">
        {dayName(now)}, {clock(now)}
      </p>
      {live && (
        <Status tone="ok" className="mt-2.5 text-[13.5px] wide:hidden">
          Live
        </Status>
      )}
    </header>
  );
}
