import { WEEKDAYS } from "@/lib/client/words";
import { DAY_NAMES } from "@/lib/time";
import { TextButton } from "../ui";

export function DaysField({
  days,
  error,
  onChange,
}: {
  days: number[];
  error: string | undefined;
  onChange: (days: number[]) => void;
}) {
  const weekdays = days.length === 5 && WEEKDAYS.every((day) => days.includes(day));
  return (
    <fieldset data-error={error ? "" : undefined} className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
      <legend className="sr-only">Days</legend>
      <div className="flex min-h-6 items-center justify-between">
        <span aria-hidden="true" className="font-semibold text-sm">
          Days
        </span>
        {!weekdays && (
          <TextButton onClick={() => onChange(WEEKDAYS)} className="-my-3">
            Weekdays
          </TextButton>
        )}
      </div>
      <div className="flex gap-1.5">
        {DAY_NAMES.map((name, n) => {
          const on = days.includes(n + 1);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              aria-label={name}
              onClick={() => onChange(on ? days.filter((day) => day !== n + 1) : [...days, n + 1])}
              className={`min-h-11 min-w-0 flex-1 rounded-[13px] border font-semibold text-[13.5px] ${
                on ? "border-transparent bg-teal text-on-teal" : "border-line bg-inner text-mute"
              }`}
            >
              {name[0]}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="font-medium text-bad text-sm">
          {error}
        </p>
      )}
    </fieldset>
  );
}
