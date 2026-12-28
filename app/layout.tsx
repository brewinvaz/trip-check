import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { FIRST_PAINT } from "@/lib/client/theme-script";
import { getAlertCount } from "@/lib/server/counts";
import { first } from "@/lib/server/first";
import "./globals.css";

// Loaded with the page, with a fallback of the same width, so words don't move when it arrives.
const geist = localFont({
  src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--geist",
});

export const metadata: Metadata = {
  title: { default: "Trip Check", template: "%s · Trip Check" },
  description: "Is my trip okay right now? Live answers for your TTC commute.",
  applicationName: "Trip Check",
  // A shared link shows the name and description of its own screen.
  openGraph: { siteName: "Trip Check", type: "website", locale: "en_CA" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function Layout({ children }: { children: ReactNode }) {
  await connection();
  // The number floats over its icon, so a slow answer can come later without moving anything.
  const alerts = await first(getAlertCount(), 400);
  return (
    <html lang="en-CA" className={geist.variable} suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own fixed script, run before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body>
        <Shell alerts={alerts}>{children}</Shell>
      </body>
    </html>
  );
}
