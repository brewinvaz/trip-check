"use client";

import { useEffect, useLayoutEffect } from "react";
import { SIGN, signPicture } from "@/lib/sign";

const CSS = `
:root { color-scheme: light dark; }
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"] { color-scheme: dark; }
body { display: grid; min-height: 100dvh; margin: 0; padding: 20px; box-sizing: border-box; place-items: center;
  background: linear-gradient(light-dark(#7fb0ee, #04081a), light-dark(#ffdcc0, #3a3878) 46%, light-dark(#e9eef5, #060a11));
  color: light-dark(#0b1524, #f1f5fb); font: 16px/1.5 system-ui, sans-serif; }
main { display: grid; gap: 12px; width: 100%; max-width: 420px; padding: 20px; box-sizing: border-box; border-radius: 26px;
  border: 1px solid light-dark(#fff, #ffffff24); background: light-dark(#f8fbfff2, #131d30f2); }
img { width: 100%; height: auto; }
h1 { margin: 6px 0 0; font-size: 27px; font-weight: 600; line-height: 1.1; letter-spacing: -.03em; }
p { margin: 0 0 4px; }
button, a { display: grid; min-height: 48px; place-items: center; box-sizing: border-box; border: 1px solid light-dark(#05696b8c, #47d7cc8c);
  border-radius: 17px; background: light-dark(#f1f7f7, #15323c); color: light-dark(#05696b, #47d7cc); font: inherit; font-weight: 600; text-decoration: none; cursor: pointer; }
button { border: 0; background: light-dark(#05696b, #47d7cc); color: light-dark(#fff, #03211f); }
:focus-visible { outline: 3px solid light-dark(#08787a, #47d7cc); outline-offset: 3px; }
`;

/** When the whole app fails, its styles and parts may be what failed, so this page brings its own. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  useLayoutEffect(() => {
    try {
      const theme = localStorage.getItem("trip-theme");
      if (theme) document.documentElement.dataset.theme = theme;
    } catch {}
  }, []);
  return (
    <html lang="en-CA">
      <head>
        <title>Something went wrong · Trip Check</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{CSS}</style>
      </head>
      <body>
        <main>
          {/* biome-ignore lint/performance/noImgElement: it is drawn in code, so there is no file to make smaller */}
          <img src={signPicture(500)} alt="" {...SIGN} />
          <h1>Something went wrong</h1>
          <p>That's our fault, so try again in a moment.</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
          <a href="/">Go to Home</a>
        </main>
      </body>
    </html>
  );
}
