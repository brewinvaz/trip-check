"use client";

import {
  type ButtonHTMLAttributes,
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
} from "react";
import { Arrow } from "@/components/Arrow";

/** True once someone has answered something, so that opening the form doesn't move them down the page. */
export const Answering = createContext<RefObject<boolean> | null>(null);

/** One question. When it follows an answer, the focus moves to it. Give each one its own `key`. */
export function Question({ text, children }: { text: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const answering = useContext(Answering);
  useEffect(() => {
    if (!answering?.current) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [answering]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
      <h3
        ref={heading}
        tabIndex={-1}
        className="scroll-mt-44 font-semibold text-[17px] outline-none"
      >
        {text}
      </h3>
      {children}
    </div>
  );
}

/** One row to choose, easy to tap. */
export function Choice({
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={`inner opens flex min-h-12 w-full items-center gap-3 px-3.5 py-2 text-left font-medium focus-visible:-outline-offset-2 ${className}`}
    >
      {children}
      <Arrow />
    </button>
  );
}

/** Up and down move between the choices, as they do in a menu. */
export function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset
      aria-label={label}
      className="scroll-more m-0 grid max-h-[26rem] min-w-0 content-start gap-1.5 overflow-y-auto overscroll-contain border-0 p-0"
      onKeyDown={(event) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step) return;
        const all = [...event.currentTarget.querySelectorAll("button")];
        const next = all[all.indexOf(event.target as HTMLButtonElement) + step];
        if (next) {
          event.preventDefault();
          next.focus();
        }
      }}
    >
      {children}
    </fieldset>
  );
}
