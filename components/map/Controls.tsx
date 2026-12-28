"use client";

import { type Ref, useState } from "react";
import { useFocusBack } from "@/lib/client/useFocusBack";
import { Icon, type IconName } from "../Icon";
import { OptionsPanel } from "./OptionsPanel";
import { tellMap, useWhere } from "./state";

function Control({
  icon,
  label,
  className = "",
  busy,
  ref,
  onClick,
}: {
  icon: IconName;
  label: string;
  className?: string;
  busy?: boolean;
  ref?: Ref<HTMLButtonElement>;
  onClick: () => void;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-busy={busy}
      title={label}
      onClick={onClick}
      className={`grid size-[46px] place-items-center text-ink aria-busy:animate-pulse ${className}`}
    >
      <Icon name={icon} />
    </button>
  );
}

/** The buttons stacked at the side of the map, and the options that the first one opens. */
export function Controls() {
  const [open, setOpen] = useState(false);
  const opener = useFocusBack<HTMLButtonElement>(open);
  const where = useWhere();
  return (
    <div className="relative grid justify-items-end">
      <div className="glass-map grid w-fit divide-y divide-line overflow-hidden rounded-[18px]!">
        <Control ref={opener} icon="layers" label="Map options" onClick={() => setOpen(true)} />
        <Control
          icon="locate"
          label="Show where I am"
          busy={where === "asking"}
          className={where === "shown" ? "text-teal" : ""}
          onClick={() => tellMap("locate")}
        />
        <Control icon="fit" label="Fit the map" onClick={() => tellMap("fit")} />
      </div>
      {open && <OptionsPanel onClose={() => setOpen(false)} />}
    </div>
  );
}
