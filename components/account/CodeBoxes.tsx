"use client";

import type { RefObject } from "react";

const PLACES = [0, 1, 2, 3, 4, 5];

/** Six boxes with one real field over them, so typing, pasting, deleting and codes offered by the phone just work. */
export function CodeBoxes({
  value,
  onChange,
  invalid,
  disabled,
  field,
}: {
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  disabled: boolean;
  field: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="group relative">
      <div aria-hidden="true" className="grid grid-cols-6 gap-2">
        {PLACES.map((place) => (
          <span
            key={place}
            className={`inner grid h-[60px] place-items-center font-semibold text-[27px] tabular-nums ${
              invalid ? "border-bad" : ""
            } ${
              place === Math.min(value.length, 5)
                ? "group-focus-within:shadow-[inset_0_0_0_2px_var(--teal)]"
                : ""
            }`}
          >
            {value[place]}
          </span>
        ))}
      </div>
      <input
        ref={field}
        name="code"
        aria-label="Six-digit code"
        aria-invalid={invalid}
        aria-describedby="signin-error"
        autoComplete="one-time-code"
        inputMode="numeric"
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
        onClick={({ currentTarget }) => currentTarget.setSelectionRange(6, 6)}
        className="absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
