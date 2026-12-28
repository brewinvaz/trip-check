import type { CSSProperties } from "react";

export const FADE = "transition-colors duration-[320ms] ease-[cubic-bezier(.22,1,.36,1)]";

/**
 * The shape behind the chosen one of a few equal parts. It slides to the next choice. CSS works out its
 * place from `at`, so the server draws it where it belongs. With nothing chosen (-1) there is none, and
 * the first choice appears in place. Its box is `relative`, with `inset` px of padding and `gap` px between.
 */
export function Highlight({
  at,
  of,
  inset = 0,
  gap = 0,
  className,
}: {
  at: number;
  of: number;
  inset?: number;
  gap?: number;
  className: string;
}) {
  if (at < 0) return null;
  const place = { "--at": at, "--of": of, "--inset": `${inset}px`, "--gap": `${gap}px` };
  return (
    <span
      aria-hidden="true"
      style={place as CSSProperties}
      className={`pointer-events-none absolute inset-y-(--inset) left-(--inset) w-[calc((100%-2*var(--inset)-(var(--of)-1)*var(--gap))/var(--of))] transition-transform duration-[320ms] ease-[cubic-bezier(.22,1,.36,1)] [transform:translateX(calc(var(--at)*(100%+var(--gap))))] ${className}`}
    />
  );
}
