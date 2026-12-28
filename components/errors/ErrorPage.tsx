import type { ReactNode } from "react";
import { SIGN, signPicture } from "@/lib/sign";
import { Sky } from "../Sky";
import { Card } from "../ui";

/** A page that couldn't be shown: the skyline, a streetcar's sign, what happened, and a way on. */
export function ErrorPage({
  code,
  title,
  text,
  children,
}: {
  code: 404 | 500;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    // A departure board has no frame around it, so there the page brings its own space.
    <div className="[body>&]:p-5">
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 -z-10 h-[960px] min-h-lvh wide:hidden"
      >
        <Sky sharp id="error-phone" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 hidden h-64 overflow-hidden [mask-image:linear-gradient(#000_56%,#0000_90%)] wide:block"
      >
        <div className="absolute inset-x-0 -top-[34px] h-[880px]">
          <Sky sharp id="error-wide" />
        </div>
      </div>
      <Card className="mx-auto mt-[168px] grid max-w-[560px] gap-3 p-5">
        {/* biome-ignore lint/performance/noImgElement: it is drawn in code, so there is no file to make smaller */}
        <img src={signPicture(code)} alt="" {...SIGN} className="h-auto w-full" />
        <h1 className="mt-1.5 text-balance font-semibold text-[27px] leading-[1.1] tracking-[-.03em]">
          {title}
        </h1>
        <p>{text}</p>
        <div className="mt-1 grid gap-2.5">{children}</div>
      </Card>
    </div>
  );
}
