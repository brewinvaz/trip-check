"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useLayoutEffect, useState } from "react";
import { paint, paintBar } from "@/lib/client/theme";
import type { AlertCount as Alerts } from "@/lib/types";
import { AlertCount } from "./alerts/AlertCount";
import { FADE, Highlight } from "./Highlight";
import { Icon, type IconName } from "./Icon";
import { MapFloats } from "./map/MapFloats";
import { Sky } from "./Sky";

const LiveMap = dynamic(() => import("./map/LiveMap"), { ssr: false });

const TABS: { href: string; name: string; icon: IconName; also: string[] }[] = [
  { href: "/", name: "Home", icon: "home", also: ["/commutes"] },
  { href: "/map", name: "Map", icon: "map", also: ["/vehicles", "/nearby"] },
  { href: "/alerts", name: "Alerts", icon: "bell", also: ["/access"] },
  {
    href: "/routes",
    name: "Routes",
    icon: "list",
    also: ["/stops", "/stations", "/search", "/board"],
  },
  { href: "/you", name: "You", icon: "person", also: ["/signin", "/sources", "/notifications"] },
];

const tabAt = (path: string) =>
  TABS.findIndex(
    ({ href, also }) =>
      path === href ||
      (href !== "/" && path.startsWith(`${href}/`)) ||
      also.some((start) => path.startsWith(start)),
  );

function Tabs({ path, alerts }: { path: string; alerts?: Alerts }) {
  const at = tabAt(path);
  return (
    <>
      <Highlight
        at={at}
        of={TABS.length}
        inset={6}
        className="rounded-[26px] bg-teal/15 wide:inset-x-2 wide:top-3 wide:bottom-auto wide:h-[62px] wide:w-auto wide:rounded-[21px] wide:[transform:translateY(calc(var(--at)*(100%+6px)))]"
      />
      {TABS.map(({ href, name, icon }, n) => (
        <Link
          key={href}
          href={href}
          aria-current={n === at ? "page" : undefined}
          className={`relative grid h-[54px] min-w-0 flex-1 place-content-center justify-items-center gap-0.5 rounded-[26px] font-medium text-[11.5px] no-underline wide:h-[62px] wide:flex-none wide:rounded-[21px] ${FADE} ${n === at ? "text-teal" : "text-mute"}`}
        >
          <span className="relative">
            <Icon name={icon} />
            {href === "/alerts" && <AlertCount initial={alerts} />}
          </span>
          {name}
        </Link>
      ))}
    </>
  );
}

/** Null until the page has loaded in a browser. */
function useWide(): boolean | null {
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => {
    const query = matchMedia("(min-width: 64rem)");
    const read = () => setWide(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return wide;
}

/**
 * On a phone, screens scroll over the sky with a floating tab bar. In a wide window, a rail and a panel
 * float over the live map, which stays put while screens change.
 */
export function Shell({ children, alerts }: { children: ReactNode; alerts?: Alerts }) {
  const path = usePathname();
  const wide = useWide();
  const onMap = path === "/map" || path.startsWith("/vehicles/");

  // The browser draws the page itself when an address has nothing behind it, and skips the script in <head>.
  useLayoutEffect(() => {
    if (!document.documentElement.dataset.theme) paint();
  }, []);

  useEffect(() => {
    paintBar();
    const query = matchMedia("(prefers-color-scheme: dark)");
    query.addEventListener("change", paint);
    return () => query.removeEventListener("change", paint);
  }, []);

  // The departure board fills the screen.
  if (path.startsWith("/board/")) return children;

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-teal focus:px-4 focus:py-3 focus:text-on-teal"
      >
        Skip to content
      </a>
      {/* Its height never follows the browser's toolbar, or the skyline would slide as people scroll. */}
      <div className="fixed inset-x-0 top-0 -z-10 h-[960px] min-h-lvh">
        <div className={`absolute inset-0 wide:hidden ${onMap ? "hidden" : ""}`}>
          <Sky sharp={path === "/"} id="phone" />
        </div>
      </div>
      {(wide || (wide === false && onMap)) && (
        <div className="fixed inset-0 z-0">
          <LiveMap />
        </div>
      )}
      <MapFloats />
      <nav
        aria-label="Main"
        className="glass-map fixed inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-[460px] rounded-[32px] p-1.5 wide:inset-x-auto wide:top-[18px] wide:bottom-[18px] wide:left-[18px] wide:w-[84px] wide:flex-col wide:gap-1.5 wide:rounded-[30px] wide:px-2 wide:py-3"
      >
        <Tabs path={path} alerts={alerts} />
      </nav>
      {/* A phone's map screen draws its own controls, so only its cards can be touched. */}
      <div
        className={`relative z-10 wide:fixed wide:top-[18px] wide:bottom-[18px] wide:left-[118px] wide:w-[436px] wide:overflow-hidden wide:rounded-[30px] wide:[&]:pointer-events-auto ${onMap ? "pointer-events-none" : ""}`}
      >
        <div
          aria-hidden="true"
          className="glass-panel absolute inset-0 hidden overflow-hidden rounded-[30px] wide:block"
        >
          <div className="absolute inset-x-0 top-0 h-44 overflow-hidden [mask-image:linear-gradient(#000_56%,#0000_77%)]">
            <div className="absolute inset-x-0 -top-[34px] h-[880px]">
              <Sky sharp={path === "/"} id="wide" />
            </div>
          </div>
        </div>
        <main
          id="content"
          className={
            onMap
              ? "panel-body wide:relative wide:h-full wide:scroll-pt-6 wide:overflow-y-auto wide:px-[18px] wide:py-6"
              : "panel-body relative mx-auto grid max-w-[560px] grid-cols-[minmax(0,1fr)] content-start gap-3 px-4 pt-[max(20px,env(safe-area-inset-top))] pb-32 wide:h-full wide:max-w-none wide:scroll-pt-6 wide:overflow-y-auto wide:px-[18px] wide:py-6"
          }
        >
          {children}
        </main>
      </div>
    </>
  );
}
