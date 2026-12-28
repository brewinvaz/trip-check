export interface Dot {
  x: number;
  y: number;
  /** Stays where it is, and the others move away from it. */
  fixed?: boolean;
}

const ROUNDS = 5;

/**
 * Nudges dots that sit on top of each other apart, in pixels. None moves farther than `most`, so each
 * one still shows roughly where its vehicle is.
 */
export function spread<T extends Dot>(dots: T[], gap: number, most: number): T[] {
  const moved = dots.map((dot) => ({ ...dot }));
  for (let round = 0; round < ROUNDS; round++) {
    let touched = false;
    for (const [a, b, seed] of neighbours(moved, gap)) {
      if (push(a, b, gap, seed)) touched = true;
    }
    if (!touched) break;
    moved.forEach((dot, n) => {
      keepNear(dot, dots[n] as T, most);
    });
  }
  return moved;
}

/** Pairs in the same or touching squares of a grid, so 1,600 vehicles don't need a million checks. */
function* neighbours<T extends Dot>(dots: T[], size: number): Generator<[T, T, number]> {
  const cells = new Map<string, number[]>();
  const squareOf = ({ x, y }: Dot) => [Math.floor(x / size), Math.floor(y / size)] as const;
  for (const [n, dot] of dots.entries()) {
    const key = squareOf(dot).join();
    const cell = cells.get(key);
    if (cell) cell.push(n);
    else cells.set(key, [n]);
  }
  for (const [n, dot] of dots.entries()) {
    const [column, row] = squareOf(dot);
    for (let x = column - 1; x <= column + 1; x++) {
      for (let y = row - 1; y <= row + 1; y++) {
        for (const other of cells.get(`${x},${y}`) ?? []) {
          const b = dots[other];
          if (b && other > n) yield [dot, b, n];
        }
      }
    }
  }
}

function push(a: Dot, b: Dot, gap: number, seed: number): boolean {
  let x = b.x - a.x;
  let y = b.y - a.y;
  const apart = Math.hypot(x, y);
  if (apart >= gap || (a.fixed && b.fixed)) return false;
  if (apart < 0.01) {
    // The golden angle fans out dots that share one spot.
    x = Math.cos(seed * 2.4);
    y = Math.sin(seed * 2.4);
  } else {
    x /= apart;
    y /= apart;
  }
  const move = (gap - apart) / (a.fixed || b.fixed ? 1 : 2);
  if (!a.fixed) {
    a.x -= x * move;
    a.y -= y * move;
  }
  if (!b.fixed) {
    b.x += x * move;
    b.y += y * move;
  }
  return true;
}

function keepNear(dot: Dot, home: Dot, most: number): void {
  const x = dot.x - home.x;
  const y = dot.y - home.y;
  const away = Math.hypot(x, y);
  if (away <= most) return;
  dot.x = home.x + (x / away) * most;
  dot.y = home.y + (y / away) * most;
}
