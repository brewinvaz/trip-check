/**
 * Toronto from the lake. Every colour is a CSS variable, so one drawing serves both themes, the time of
 * day and a disrupted trip.
 */
function picture() {
  let seed = 2024;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const at = (n: number) => n.toFixed(1);

  const stars = Array.from(
    { length: 50 },
    () => `M${at(next() * 430)} ${at(next() * 150)}h.01`,
  ).join("");
  const glints = Array.from(
    { length: 80 },
    () => `M${at(next() * 430)} ${at(356 + next() * 510)}h${at(10 + next() * 46)}`,
  ).join("");

  seed = 90210;
  const row = (height: number, lit: string[]) => {
    let blocks = "";
    for (let x = -8; x < 430; ) {
      const width = 18 + next() * 24;
      const tall = height * (0.45 + next() * 0.75);
      blocks += `M${at(x)} 352V${at(352 - tall)}h${at(width)}V352z`;
      for (let y = 360 - tall; y < 344; y += 9) {
        for (let left = x + 4; left < x + width - 4; left += 6) {
          if (next() > 0.6)
            lit[Math.floor(next() * lit.length)] += `M${at(left)} ${at(y)}h2.6v4h-2.6z`;
        }
      }
      x += width + 1;
    }
    return blocks;
  };
  const far = row(178, [""]);
  const windows = ["", "", ""];
  const near = row(122, windows);

  const colours = ["#ffab73", "#ffd36b", "#5f97f2", "#ff8f7a", "var(--glow)", "#c79bff", "#5fc4f0"];
  const lights = Array.from({ length: 24 }, (_, n) => ({
    x: at(next() * 430),
    y: at(362 + next() * 400),
    width: at(7 + next() * 17),
    height: at(50 + next() * 150),
    fill: colours[n % 7],
    opacity: at(0.35 + next() * 0.35),
  }));
  return { stars, glints, far, near, windows, lights };
}

const art = picture();

function Drawing({ id }: { id: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 430 880"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full [--glow:#19c98a]"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          {[0, 0.13, 0.23, 0.3].map((offset, n) => (
            <stop key={offset} offset={offset} stopColor={`var(--sky-${n + 1})`} />
          ))}
        </linearGradient>
      </defs>
      <rect width="430" height="880" fill={`url(#${id})`} />
      <path
        className="only-dark"
        d={art.stars}
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".5"
      />
      <path d={art.far} fill="var(--city-far)" />
      <g fill="var(--tower)">
        <path d="M293 352l8-226h6l8 226z" />
        <path d="M291 134q13-13 26 0l-3 11h-20z" />
        <path d="M302 124l1.300-44h1.400l1.300 44z" />
      </g>
      <circle cx="304" cy="79" r="2.300" fill="#ff5d67" />
      <path d={art.near} fill="var(--city-near)" />
      {art.windows.map((d, n) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: three fixed layers of windows
        <path key={n} d={d} fill="var(--window)" opacity={0.3 + n * 0.25} />
      ))}
      <rect y="350" width="430" height="530" fill="var(--lake)" />
      <path d={art.glints} stroke="var(--glint)" strokeWidth="1.6" opacity=".25" />
      <g style={{ filter: "blur(7px)" }}>
        {art.lights.map((light, n) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed picture
          <rect key={n} {...light} rx="9" />
        ))}
      </g>
    </svg>
  );
}

/** `sharp` leaves the skyline clear at the top, as Home does. Below it, the same picture is blurred. */
export function Sky({ sharp, id }: { sharp: boolean; id: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-ground">
      {sharp && <Drawing id={`${id}-sharp`} />}
      <div className="sky-blur absolute inset-0 overflow-hidden" data-full={!sharp}>
        <div className="soft absolute inset-[-24px]">
          <Drawing id={`${id}-soft`} />
        </div>
      </div>
    </div>
  );
}
