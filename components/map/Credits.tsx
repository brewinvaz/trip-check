const link = "whitespace-nowrap text-inherit underline-offset-2 hover:underline";

/** The pill it sits in on a phone, where it has no card of its own. */
export const CREDITS_PILL = "glass-map w-fit rounded-xl! px-2.5 py-0.5 shadow-none!";

/** What is an estimate, and whose map and data this is. It has to stay in sight. */
export function Credits({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11px] text-mute max-[360px]:text-[9.5px] ${className}`}>
      Where trains are is an estimate
      <br />
      <a className={link} href="https://www.openstreetmap.org/copyright">
        © OpenStreetMap
      </a>
      {" · "}
      <a className={link} href="https://openfreemap.org">
        OpenFreeMap
      </a>
      {" · "}
      <a className={link} href="https://openmaptiles.org">
        OpenMapTiles
      </a>
      {" · "}
      <a className={link} href="https://open.toronto.ca">
        TTC data
      </a>
    </p>
  );
}
