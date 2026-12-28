const link = "text-inherit underline-offset-2 hover:underline";

/** What is an estimate, and whose map and data this is. It has to stay in sight. */
export function Credits({ className = "" }: { className?: string }) {
  return (
    <p
      className={`glass-map w-fit rounded-xl! px-2.5 py-0.5 text-[11px] text-mute shadow-none! ${className}`}
    >
      Where trains are is an estimate
      <br className="wide:hidden" />
      <span className="hidden wide:inline"> · </span>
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
