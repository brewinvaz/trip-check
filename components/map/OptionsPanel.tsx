"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { Icon, type IconName } from "../Icon";
import { Row, Switch } from "../ui";
import { Legend } from "./Legend";
import { setMapOptions, useMapOptions } from "./state";

function OptionRow({
  option,
  icon,
  name,
  detail,
}: {
  option: "docks" | "roads";
  icon: IconName;
  name: string;
  detail: string;
}) {
  const options = useMapOptions();
  return (
    <div className="border-line border-t pt-2">
      <Row
        start={<Icon name={icon} className="text-mute" />}
        title={name}
        detail={detail}
        end={
          <Switch
            on={options[option]}
            label={name}
            onChange={(on) => setMapOptions({ [option]: on })}
          />
        }
      />
    </div>
  );
}

/** What the map shows and in which colours. It opens over the buttons beside the map. */
export function OptionsPanel({ onClose }: { onClose: () => void }) {
  const close = useEffectEvent(onClose);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const leave = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // The sheet under it listens for Escape too.
      event.stopPropagation();
      close();
    };
    document.addEventListener("keydown", leave, true);
    return () => document.removeEventListener("keydown", leave, true);
  }, []);
  return (
    <section
      aria-label="Map options"
      className="glass-map absolute! top-0 right-0 z-10 grid w-[min(330px,calc(100vw-32px))] gap-2 p-4 pt-2"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-[17px]">Map options</h2>
        <button
          type="button"
          aria-label="Close"
          ref={first}
          onClick={onClose}
          className="-mr-2 grid size-11 place-items-center text-mute"
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      {/* A wide window always shows the colours, at the bottom right. */}
      <div className="wide:hidden">
        <Legend />
      </div>
      <OptionRow option="docks" icon="bike" name="Bike Share" detail="Bikes and free docks" />
      <OptionRow
        option="roads"
        icon="road"
        name="Road closures"
        detail="They can slow buses and streetcars"
      />
    </section>
  );
}
