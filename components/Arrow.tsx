import { Icon } from "./Icon";

/** At the end of a row or card that opens something. */
export function Arrow({ className = "" }: { className?: string }) {
  return <Icon name="next" size={17} className={`text-mute ${className}`} />;
}

/** At the end of a `summary`. It points down, and up once the part under it is open. */
export function Fold() {
  return <Icon name="down" size={17} className="fold text-teal" />;
}
