import type { FeedStatus, Mode, Spacing, Stop } from "@/lib/types";
import { Fold } from "../Arrow";
import { Icon } from "../Icon";
import { Card, FeedNote, Source } from "../ui";
import { type Sentence, type Strip, sentencesOf, streetsOf, stripOf, vehicleWord } from "./spacing";

const SHOWN = 3;
const percent = (at: number) => `${at * 100}%`;

/** The vehicles as dots along the route, with long gaps and bunches marked and put into words. */
export function SpacingCard({
  feed,
  spacing,
  mode,
  ends,
  stops,
  now,
}: {
  feed: FeedStatus;
  spacing: Spacing | undefined;
  mode: Mode;
  /** The names of the first and last stops. */
  ends: [string, string];
  stops: Record<string, Stop>;
  now: number;
}) {
  const many = vehicleWord(mode);
  if (feed.state !== "live")
    return <FeedNote feed={feed} what={`${vehicleWord(mode, false)} positions`} />;
  if (!spacing?.vehicles.length)
    return (
      <Card>
        <b className="font-semibold">No {many} are out this way right now</b>
        <p className="mt-1 text-mute text-sm">The times below are from the timetable.</p>
      </Card>
    );

  const known = spacing.gaps !== null && spacing.bunches !== null;
  const sentences = sentencesOf(spacing, mode, stops);
  const count = spacing.vehicles.length;
  const title = !known
    ? `Where the ${many} are`
    : sentences.length
      ? `The ${many} aren't evenly spaced`
      : count > 1
        ? `The ${many} are evenly spaced`
        : `One ${vehicleWord(mode, false)} is out this way`;
  return (
    <Card className="grid gap-3.5 p-[17px]">
      <h2 className="font-semibold text-base">{title}</h2>
      <StripPicture strip={stripOf(spacing)} mode={mode} ends={ends} />
      {!known && (
        <p className="text-mute text-sm">
          The TTC isn't sending arrival times for this route, so we can't measure the gaps.
        </p>
      )}
      {sentences.length > 0 && <Sentences sentences={sentences} />}
      <Source feed={feed} now={now} />
    </Card>
  );
}

function StripPicture({ strip, mode, ends }: { strip: Strip; mode: Mode; ends: [string, string] }) {
  return (
    <div>
      {/* The words under it say the same, so a screen reader skips the picture. */}
      <div aria-hidden="true" className="relative mx-3 h-11 text-slow">
        <i className="absolute inset-x-[-10px] top-[29px] h-0.5 bg-idle/45" />
        <i className="absolute top-6 left-[-10px] h-3 w-0.5 bg-idle" />
        <i className="absolute top-6 right-[-10px] h-3 w-0.5 bg-idle" />
        {strip.gaps.map(({ id, from, to }) => (
          <i
            key={id}
            className="absolute top-[27.5px] h-[5px] rounded-full bg-slow"
            style={{
              left: `calc(${percent(from)} + 11px)`,
              right: `calc(${percent(1 - to)} + 11px)`,
            }}
          />
        ))}
        {strip.bunches.map(({ id, from, to }) => (
          <i
            key={id}
            className="absolute top-[19px] h-[22px] rounded-full border-[1.5px] border-slow bg-slow/20"
            style={{
              left: `calc(${percent(from)} - 12px)`,
              right: `calc(${percent(1 - to)} - 12px)`,
            }}
          />
        ))}
        {strip.dots.map(({ id, at }) => (
          <i
            key={id}
            className={`absolute top-[23px] size-3.5 -translate-x-1/2 rounded-full border-[2.5px] border-[var(--dot-edge)] ${mode === "streetcar" ? "bg-car" : "bg-bus"}`}
            style={{ left: percent(at) }}
          />
        ))}
        {strip.labels.map(({ id, at, text }) => (
          <b
            key={id}
            className="-translate-x-1/2 absolute top-[-5px] whitespace-nowrap font-semibold text-[13.5px]"
            style={{ left: percent(at) }}
          >
            {text}
          </b>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between gap-6 text-mute text-sm">
        <span>{streetsOf(ends[0]).cross}</span>
        <span className="text-right">{streetsOf(ends[1]).cross}</span>
      </p>
    </div>
  );
}

function Sentences({ sentences }: { sentences: Sentence[] }) {
  const more = sentences.slice(SHOWN);
  return (
    <div className="grid gap-1.5 text-sm">
      <SentenceList sentences={sentences.slice(0, SHOWN)} />
      {more.length > 0 && (
        <details>
          <summary className="opens -mx-2 flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-2 font-semibold text-teal [&::-webkit-details-marker]:hidden">
            {more.length} more
            <Fold />
          </summary>
          <SentenceList sentences={more} />
        </details>
      )}
    </div>
  );
}

const SentenceList = ({ sentences }: { sentences: Sentence[] }) => (
  <ul className="grid list-none gap-1.5 p-0">
    {sentences.map(({ id, icon, text }) => (
      <li key={id} className="flex gap-2.5">
        <Icon name={icon} size={17} className="mt-0.5 text-slow" />
        {text}
      </li>
    ))}
  </ul>
);
