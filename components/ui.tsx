import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, CSSProperties, ReactNode } from "react";
import { lineOf } from "@/lib/lines";
import { ago } from "@/lib/time";
import type { Crowding as CrowdingLevel, FeedStatus, Mode, VerdictLevel } from "@/lib/types";
import { FADE, Highlight } from "./Highlight";
import { Icon, type IconName } from "./Icon";

export type Tone = "ok" | "slow" | "bad" | "mute" | "teal";

const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
export const toneStyle = (tone: Tone) => ({ "--tone": `var(--${tone})` }) as CSSProperties;

/** `tone` washes the card with the colour of a verdict. */
export function Card({
  children,
  tone,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <section
      className={join("glass p-4", tone && "tint", className)}
      style={tone && toneStyle(tone)}
    >
      {children}
    </section>
  );
}

const buttons = {
  main: "bg-teal text-on-teal shadow-[inset_0_1px_0_#ffffff70]",
  quiet: "bg-quiet text-teal border border-teal/55 hover:border-teal",
  cancel: "text-bad border-[1.5px] border-bad",
  delete: "bg-[#c81e33] text-white",
};
export type ButtonKind = keyof typeof buttons;
const buttonClass = (kind: ButtonKind, className?: string) =>
  join(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-[17px] px-5 text-center font-semibold no-underline transition active:scale-[.98] disabled:opacity-55 aria-busy:opacity-55",
    buttons[kind],
    className,
  );

/**
 * One main button per screen. Only `delete` is solid red, and Cancel is always `cancel`. A busy button
 * ignores presses but isn't disabled, because that would throw away a keyboard's place on the screen.
 */
export function Button({
  kind = "main",
  busy,
  className,
  children,
  onClick,
  ...rest
}: ComponentProps<"button"> & { kind?: ButtonKind; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      aria-busy={busy}
      aria-disabled={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      className={buttonClass(kind, className)}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  kind = "main",
  className,
  children,
}: {
  href: string;
  kind?: ButtonKind;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(kind, className)}>
      {children}
    </Link>
  );
}

const textClass = "inline-flex min-h-11 items-center gap-1 font-semibold text-sm text-teal";
/** Words to tap inside a card. */
export function TextButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={join(textClass, "underline decoration-teal/50 underline-offset-4", className)}
    />
  );
}
/** Where a card leads. All of the card can be tapped. */
export function CardLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={join(textClass, "opener no-underline", className)}>
      {children}
      <Icon name="next" size={17} />
    </Link>
  );
}

/** A choice that is on or off. Selected is teal. */
export function Chip({
  on,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...rest}
      className={join(
        "inline-flex min-h-11 flex-none items-center justify-center gap-1.5 whitespace-nowrap rounded-[13px] border px-3.5 text-sm transition-colors duration-200",
        on ? "picked font-semibold" : "border-line bg-inner font-medium",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Pick one of a few. */
export function Segments<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset
      aria-label={label}
      className="inner relative m-0 flex min-w-0 gap-1 rounded-[14px] p-1"
    >
      <Highlight
        at={options.findIndex((option) => option.value === value)}
        of={options.length}
        inset={4}
        gap={4}
        className="rounded-[11px] bg-teal/10"
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={join(
            "relative min-h-11 min-w-0 flex-1 truncate rounded-[11px] px-2.5 text-sm",
            FADE,
            option.value === value ? "font-semibold text-teal" : "font-medium",
          )}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}

export function Switch({
  on,
  label,
  onChange,
  disabled,
}: {
  on: boolean;
  label: string;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="grid min-h-11 place-items-center disabled:opacity-55"
    >
      <span
        className={join(
          "block h-[30px] w-[50px] rounded-full p-[3px] transition",
          on ? "bg-teal" : "bg-idle/50",
        )}
      >
        <span
          className={join(
            "block size-6 rounded-full bg-white shadow transition",
            on && "translate-x-5",
          )}
        />
      </span>
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed as children
    <label className="grid gap-1.5">
      <span className="font-semibold text-sm">{label}</span>
      {children}
      {hint && !error && <span className="text-mute text-sm">{hint}</span>}
      {error && (
        <span role="alert" className="font-medium text-bad text-sm">
          {error}
        </span>
      )}
    </label>
  );
}

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return (
    <input
      {...rest}
      className={join(
        "inner min-h-12 w-full min-w-0 px-4 text-base text-ink placeholder:text-mute",
        className,
      )}
    />
  );
}

/** A route's number: buses red, streetcars blue, and subway lines in their own colour. */
export function RouteBadge({
  id,
  mode,
  className,
}: {
  id: string;
  mode: Mode;
  className?: string;
}) {
  const line = mode === "subway" ? lineOf(id) : undefined;
  const style = line && { background: line.color, color: line.textColor };
  return (
    <span
      style={style}
      className={join(
        "inline-grid h-[26px] min-w-[26px] flex-none place-items-center rounded-lg px-2 font-bold text-[13px] tabular-nums",
        !line && (mode === "streetcar" ? "bg-car text-on-route" : "bg-bus text-on-route"),
        className,
      )}
    >
      {mode === "subway" ? <span className="sr-only">Line </span> : null}
      {id}
    </span>
  );
}

export function LineDot({ id, size = 34 }: { id: string; size?: number }) {
  const line = lineOf(id);
  return (
    <span
      style={{
        background: line?.color,
        color: line?.textColor,
        width: size,
        height: size,
        fontSize: size * 0.45,
      }}
      className="grid flex-none place-items-center rounded-full font-bold shadow-[inset_0_1px_0_#fff6]"
    >
      <span className="sr-only">Line </span>
      {id}
    </span>
  );
}

/** A glowing dot and a word, so colour is never the only sign. */
export function Status({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      style={toneStyle(tone)}
      className={join(
        "inline-flex items-center gap-2.5 whitespace-nowrap font-semibold text-[var(--tone)] text-sm",
        className,
      )}
    >
      <i className="orb" />
      {children}
    </span>
  );
}

export const VERDICTS: Record<VerdictLevel, { tone: Tone; word: string }> = {
  ok: { tone: "ok", word: "Okay" },
  slower: { tone: "slow", word: "Slower" },
  disrupted: { tone: "bad", word: "Disrupted" },
  not_running: { tone: "mute", word: "Not running" },
  unknown: { tone: "mute", word: "Can't tell" },
};

/** A small icon and a word, such as lateness or where a time came from. */
export function Mark({
  icon,
  tone = "mute",
  children,
}: {
  icon: IconName;
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      style={toneStyle(tone)}
      className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-[13px] text-[var(--tone)]"
    >
      <Icon name={icon} size={14} />
      {children}
    </span>
  );
}

const CROWDING: Record<CrowdingLevel, [number, string]> = {
  seats: [1, "Seats"],
  few: [2, "Few seats"],
  full: [3, "Full"],
};

/** Three little people, filled from the left, and the word. Nothing when the feed doesn't say. */
export function Crowding({ level }: { level: CrowdingLevel | null }) {
  if (!level) return null;
  const [filled, word] = CROWDING[level];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-[13px] text-mute">
      <svg aria-hidden="true" viewBox="0 0 17 12" width="18" height="13" fill="currentColor">
        {[1, 2, 3].map((n) => (
          <g key={n} transform={`translate(${(n - 1) * 6} 0)`} opacity={n <= filled ? 1 : 0.28}>
            <circle cx="2.2" cy="1.7" r="1.7" />
            <path d="M0 12V6.3a2.2 2.2 0 0 1 4.4 0V12z" />
          </g>
        ))}
      </svg>
      {word}
    </span>
  );
}

/** On time is 1 minute early to 5 late, so "2 min late" is still green. */
export function Lateness({ seconds }: { seconds: number | null }) {
  if (seconds === null) return null;
  const minutes = Math.round(seconds / 60);
  if (seconds < -60)
    return <Mark icon="clock" tone="slow">{`${Math.max(1, -minutes)} min early`}</Mark>;
  if (seconds > 300) return <Mark icon="warning" tone="slow">{`${minutes} min late`}</Mark>;
  return (
    <Mark icon="check" tone="ok">
      {minutes >= 1 ? `${minutes} min late` : "On time"}
    </Mark>
  );
}

/** Where a time came from. Every live answer shows one of these. */
export function Source({ feed, now }: { feed: FeedStatus; now: number | null }) {
  if (feed.state === "live")
    return (
      <Mark icon="live">
        {feed.updatedAt && now ? `Live, updated ${ago(feed.updatedAt, now)}` : "Live"}
      </Mark>
    );
  if (feed.state === "stale")
    return (
      <Mark icon="warning" tone="slow">
        {feed.updatedAt
          ? `Last updated ${ago(feed.updatedAt, now ?? undefined)}`
          : "Not up to date"}
      </Mark>
    );
  return (
    <Mark icon="warning" tone="slow">
      Live data is down
    </Mark>
  );
}

/** Shown in place of live data that is old or missing. */
export function FeedNote({ feed, what }: { feed: FeedStatus; what: string }) {
  if (feed.state === "live") return null;
  return (
    <Note>
      {feed.state === "stale"
        ? `The TTC's ${what} stopped updating, so we're not showing them.`
        : `We can't get the TTC's ${what} right now. We'll keep trying.`}
    </Note>
  );
}

export function Note({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div role="status" className="warn grid gap-0.5 px-4 py-3">
      {title && <b className="font-semibold">{title}</b>}
      <span className="text-sm">{children}</span>
    </div>
  );
}

/** Nothing to show, and what to do about it. */
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="grid justify-items-start gap-2 p-5">
      <b className="font-semibold text-[17px]">{title}</b>
      {children && <div className="text-mute">{children}</div>}
    </Card>
  );
}

export function Failed({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <Card className="grid justify-items-start gap-3 p-5">
      <p role="alert">{error}</p>
      {onRetry && (
        <Button kind="quiet" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Card>
  );
}

/** `height` is about how tall the answer will be, so that what is under it stays put. */
export function Loading({ rows = 3, height }: { rows?: number; height?: number }) {
  return (
    <section className="glass grid content-start gap-3 p-5" style={{ minHeight: height }}>
      <span role="status" className="sr-only">
        Loading
      </span>
      {Array.from({ length: rows }, (_, n) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the rows are all the same
        <span key={n} className="shimmer h-6" style={{ width: `${92 - n * 14}%` }} />
      ))}
    </section>
  );
}

/** The top of every screen but Home and the map. */
export function PageHeader({
  title,
  back,
  children,
}: {
  title: string;
  back?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex min-h-11 items-center gap-2 px-1.5 pb-1">
      {back && (
        <Link
          href={back}
          aria-label="Back"
          className="-ml-2 grid size-11 flex-none place-items-center rounded-full text-ink"
        >
          <Icon name="back" />
        </Link>
      )}
      <h1
        className={join(
          "min-w-0 flex-1 text-balance font-semibold leading-[1.1] tracking-[-.03em]",
          title.length > 24 ? "text-[21px]" : "text-[27px]",
        )}
      >
        {title}
      </h1>
      {children}
    </header>
  );
}

/** One line of a list: something at the start, a title with small text under it, and something at the end. */
export function Row({
  start,
  title,
  detail,
  end,
}: {
  start?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-center gap-3">
      {start}
      <div className="min-w-0 flex-1">
        <div className="font-medium">{title}</div>
        {detail && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13.5px] text-mute">
            {detail}
          </div>
        )}
      </div>
      {end}
    </div>
  );
}

/**
 * The next departure, in type sized for a number. A word that big shouts, so "Due" is smaller. It
 * stands on the same line, and the number's size still sets the height.
 */
export function Next({ value }: { value: number | string }) {
  const due = typeof value === "number" ? value < 1 : value === "Due";
  if (!due) return value;
  return <span className="text-[max(.6em,16px)] tracking-[-.01em]">Due</span>;
}

/** "3 min", with the clock time under it. */
export function Minutes({ value, at }: { value: number; at?: string }) {
  return (
    <span className="flex-none text-right leading-tight">
      <b className="font-semibold text-[23px] tabular-nums tracking-[-.04em]">
        <Next value={value} />
      </b>
      {value >= 1 && <span className="text-mute text-sm"> min</span>}
      {at && <span className="block text-[13px] text-mute">{at}</span>}
    </span>
  );
}
