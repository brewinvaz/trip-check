import { ShareButton } from "../ShareButton";
import { ButtonLink } from "../ui";

/** What else can be done with a stop or station. */
export function PlaceLinks({
  kind,
  id,
  name,
  stationId = null,
}: {
  kind: "stop" | "station";
  id: string;
  name: string;
  stationId?: string | null;
}) {
  const at = encodeURIComponent(id);
  return (
    <div className="glass grid gap-2.5 p-3">
      <ButtonLink href={`/board/${kind}/${at}`} kind="quiet">
        Open the departure board
      </ButtonLink>
      <div className="flex flex-wrap gap-2.5 *:min-h-12 *:flex-1">
        {stationId && (
          <ButtonLink href={`/stations/${encodeURIComponent(stationId)}`} kind="quiet">
            Station
          </ButtonLink>
        )}
        <ButtonLink href={`/map?${kind}=${at}`} kind="quiet" className="wide:hidden">
          Map
        </ButtonLink>
        <ShareButton title={name} />
      </div>
      {kind === "stop" && (
        <p className="px-1.5 pb-0.5 text-[13.5px] text-mute">Stop {id}, the number on the pole</p>
      )}
    </div>
  );
}
