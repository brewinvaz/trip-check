import type { Direction } from "@/lib/types";
import { FADE, Highlight } from "../Highlight";

/** Which way to look. Nothing to choose when a route only goes one way. */
export function DirectionSwitch({
  options,
  value,
  onChange,
}: {
  options: { id: Direction; label: string }[];
  value: Direction;
  onChange: (direction: Direction) => void;
}) {
  if (options.length < 2) return null;
  return (
    <fieldset aria-label="Direction" className="relative isolate m-0 grid grid-cols-2 gap-2.5 p-0">
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className="min-h-12 rounded-[15px] border border-line bg-inner px-3.5 text-sm leading-tight"
        >
          {/* Above the highlight, which slides over both buttons. */}
          <span
            className={`relative z-10 ${FADE} ${id === value ? "font-semibold text-teal" : "font-medium"}`}
          >
            {label}
          </span>
        </button>
      ))}
      <Highlight
        at={options.findIndex(({ id }) => id === value)}
        of={2}
        gap={10}
        className="picked rounded-[15px] border"
      />
    </fieldset>
  );
}
