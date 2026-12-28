"use client";

import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { Icon } from "../Icon";

/** Farther than this is a drag, and nearer is a tap. */
const DRAG = 28;

/**
 * A glass sheet over a phone's map, and a plain card in a wide window's panel. Drag the handle up for
 * more and down for less, or down again to close it.
 */
export function Sheet({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: (open: boolean) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pull, setPull] = useState(0);
  const from = useRef<number | null>(null);
  const dragged = useRef(false);

  const close = useEffectEvent(onClose);
  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", leave);
    return () => document.removeEventListener("keydown", leave);
  }, []);

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    from.current = event.clientY;
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (from.current !== null) setPull(Math.max(-24, event.clientY - from.current));
  };
  const end = (event: PointerEvent) => {
    if (from.current === null) return;
    const moved = event.clientY - from.current;
    from.current = null;
    dragged.current = Math.abs(moved) > 6;
    setPull(0);
    if (moved < -DRAG) setOpen(true);
    else if (moved > DRAG && open) setOpen(false);
    else if (moved > DRAG) onClose();
  };

  return (
    <section
      aria-label={label}
      style={{ transform: pull ? `translateY(${pull}px)` : undefined }}
      className="glass glass-map wide:[backdrop-filter:none]"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Show less" : "Show more"}
        className="absolute inset-x-14 top-0 z-10 grid h-7 touch-none place-items-center after:absolute after:inset-x-0 after:-inset-y-2 wide:hidden"
        onClick={() => {
          // The browser also sends a click at the end of a drag.
          if (!dragged.current) setOpen(!open);
          dragged.current = false;
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <span className="h-1 w-[38px] rounded-full bg-idle/60" />
      </button>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute top-3.5 right-2 z-10 grid size-11 place-items-center text-mute"
      >
        <Icon name="close" size={20} />
      </button>
      <div
        className={`px-[18px] pt-6 pb-[18px] wide:max-h-none wide:pt-5 ${open ? "scroll-more max-h-[62dvh] overflow-y-auto overscroll-contain" : ""}`}
      >
        {children(open)}
      </div>
    </section>
  );
}
