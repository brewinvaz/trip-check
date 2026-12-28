import { ShareButton } from "../ShareButton";
import { ButtonLink } from "../ui";

/** What else can be done with a route or line. A wide window shows the map already. */
export function RouteLinks({ id, name }: { id: string; name: string }) {
  return (
    <div className="flex flex-wrap gap-2.5 *:min-h-12 *:flex-1">
      <ButtonLink kind="quiet" href={`/map?route=${id}`} className="grow-[3]! wide:hidden">
        See it on the map
      </ButtonLink>
      <ShareButton title={name} />
    </div>
  );
}
