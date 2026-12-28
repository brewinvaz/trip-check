import type { Direction } from "@/lib/types";
import { Chip } from "../ui";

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
    <fieldset aria-label="Direction" className="m-0 grid grid-cols-2 gap-2.5 p-0">
      {options.map(({ id, label }) => (
        <Chip
          key={id}
          on={id === value}
          className="min-h-12! whitespace-normal! rounded-[15px]! leading-tight"
          onClick={() => onChange(id)}
        >
          {label}
        </Chip>
      ))}
    </fieldset>
  );
}
