import { LineDot, Next, RouteBadge } from "../ui";
import type { BoardRow } from "./rows";

function Times({ row }: { row: BoardRow }) {
  const [first, ...later] = row.minutes;
  if (first === undefined)
    return (
      <span className="flex-none text-right leading-tight">
        <b className="block font-semibold text-[length:clamp(20px,5.4vmin,72px)] tabular-nums">
          {row.scheduled ?? row.note}
        </b>
        {row.scheduled && (
          <span className="text-[length:clamp(14px,2.6vmin,34px)] text-mute">Scheduled</span>
        )}
      </span>
    );
  return (
    <span className="flex flex-none items-baseline gap-[.22em] text-[length:clamp(44px,12vmin,168px)] tabular-nums leading-none tracking-[-.04em]">
      {later.length > 0 && (
        <span className="mr-[.6em] hidden text-[.42em] text-mute tracking-normal landscape:inline">
          then {later.join(", ")}
        </span>
      )}
      <b className="font-semibold">
        <Next value={first} />
      </b>
      {first >= 1 && <span className="text-[.36em] text-mute tracking-normal">min</span>}
    </span>
  );
}

/** Big rows that share the height of the screen. */
export function BoardRows({ rows }: { rows: BoardRow[] }) {
  return (
    <ul className="grid min-h-0 list-none auto-rows-[minmax(0,19vmax)] content-start divide-y divide-line overflow-hidden p-0 landscape:auto-rows-[minmax(0,24vmin)]">
      {rows.map((row) => (
        <li key={row.key} className="flex min-h-0 items-center gap-[2.4vmin] overflow-hidden">
          {row.mode === "subway" ? (
            <span className="text-[length:clamp(24px,5.6vmin,80px)] [&>span]:!size-[1.8em] [&>span]:!text-[1em]">
              <LineDot id={row.id} />
            </span>
          ) : (
            <RouteBadge
              id={row.id}
              mode={row.mode}
              className="!h-[1.6em] !rounded-[.32em] !px-[.45em] !text-[length:clamp(24px,5.6vmin,80px)] min-w-[2.6em]"
            />
          )}
          <span className="min-w-0 flex-1 text-balance font-medium text-[length:clamp(20px,5.2vmin,74px)] leading-[1.12]">
            {row.towards}
            {row.minutes.length > 1 && (
              <span className="mt-1 block text-[.8em] text-mute tabular-nums landscape:hidden">
                then {row.minutes.slice(1).join(", ")} min
              </span>
            )}
          </span>
          <Times row={row} />
        </li>
      ))}
    </ul>
  );
}
