/** Seven rows of five dots for each letter on the sign. */
const LETTERS: Record<string, string> = {
  "0": ".###. #...# #...# #...# #...# #...# .###.",
  "4": "...#. ..##. .#.#. #..#. ##### ...#. ...#.",
  "5": "##### #.... ####. ....# ....# #...# .###.",
  C: ".###. #...# #.... #.... #.... #...# .###.",
  E: "##### #.... #.... ####. #.... #.... #####",
  F: "##### #.... #.... ####. #.... #.... #....",
  I: ".###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.",
  N: "#...# ##..# #.#.# #.#.# #.#.# #..## #...#",
  O: ".###. #...# #...# #...# #...# #...# .###.",
  R: "####. #...# #...# ####. #.#.. #..#. #...#",
  S: ".#### #.... #.... .###. ....# ....# ####.",
  T: "##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",
  U: "#...# #...# #...# #...# #...# #...# .###.",
  V: "#...# #...# #...# #...# #...# .#.#. ..#..",
};

/** The lit dots of some words, as a path of round line ends. `size` 2 draws each dot as a block of four. */
export function dots(words: string, left: number, top: number, size = 1): string {
  let path = "";
  [...words].forEach((letter, place) => {
    LETTERS[letter]?.split(" ").forEach((row, down) => {
      [...row].forEach((dot, across) => {
        if (dot !== "#") return;
        for (let n = 0; n < size * size; n++) {
          const x = left + (place * 6 + across) * size + (n % size);
          const y = top + down * size + Math.floor(n / size);
          path += `M${x} ${y}h.01`;
        }
      });
    });
  });
  return path;
}

const SIGNS = { 404: ["NOT IN", "SERVICE"], 500: ["OUT OF", "SERVICE"] } as const;
export const SIGN = { width: 330, height: 98 };

/** The front sign of a streetcar as a picture, so it also works on the page that can't use our styles. */
export function signPicture(code: keyof typeof SIGNS): string {
  const [first, second] = SIGNS[code];
  const lit = dots(String(code), 0, 1, 2) + dots(first, 40, 0) + dots(second, 40, 9);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6.5 -5.5 94 28">
<defs><pattern id="off" width="1" height="1" x="-.5" y="-.5" patternUnits="userSpaceOnUse"><circle cx=".5" cy=".5" r=".3" fill="#ffb52e" opacity=".11"/></pattern>
<filter id="glow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation=".9"/></filter>
<linearGradient id="glass" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect x="-6" y="-5" width="93" height="27" rx="6" fill="#2a3242"/><rect x="-5.2" y="-4.2" width="91.4" height="25.4" rx="5.2" fill="#07090d"/>
<rect x="-2.5" y="-2.5" width="86" height="22" fill="url(#off)"/>
<g fill="none" stroke="#ffb52e" stroke-linecap="round"><path d="${lit}" stroke-width="1.3" opacity=".7" filter="url(#glow)"/><path d="${lit}" stroke="#ffc44d" stroke-width=".78"/></g>
<rect x="-5.2" y="-4.2" width="91.4" height="25.4" rx="5.2" fill="url(#glass)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
