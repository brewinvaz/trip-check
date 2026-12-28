import Link from "next/link";
import { Icon } from "../Icon";
import { ResultRow } from "../search/ResultRow";
import { ButtonLink, Card, Empty } from "../ui";
import { type Near, walkMinutes } from "./nearby";

const NOTHING = {
  you: { title: "No TTC stops within a walk of you", where: "You" },
  there: { title: "No TTC stops within a walk of there", where: "This" },
};

/** Stops and stations, the closest first, each with the walk to it. */
export function NearList({ places, of }: { places: Near[]; of: keyof typeof NOTHING }) {
  if (places.length === 0) {
    const { title, where } = NOTHING[of];
    return (
      <Empty title={title}>
        <p>
          {where} may be outside Toronto, where the TTC doesn't run. Search for a stop to see its
          times from anywhere.
        </p>
        <ButtonLink href="/search" kind="quiet" className="mt-3">
          Search for a stop
        </ButtonLink>
      </Empty>
    );
  }
  return (
    <Card className="py-1.5">
      <h2 className="sr-only">Closest first</h2>
      <ul className="list-none divide-y divide-line p-0">
        {places.map((place) => (
          <li key={place.href}>
            <Link
              href={place.href}
              className="opens -mx-2 block rounded-xl px-2 text-ink no-underline"
            >
              <ResultRow result={place} end={<Walk metres={place.metres} />} />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Walk({ metres }: { metres: number }) {
  return (
    <span className="flex flex-none items-baseline gap-1 tabular-nums">
      <Icon name="walk" size={18} className="self-center text-mute" />
      <span className="sr-only">Walk </span>
      <b className="font-semibold text-[19px]">{walkMinutes(metres)}</b>
      <span className="text-mute text-sm">min</span>
    </span>
  );
}
