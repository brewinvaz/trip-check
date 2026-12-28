import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { FIRST_PAINT } from "@/lib/client/theme-script";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9eef5" },
    { media: "(prefers-color-scheme: dark)", color: "#060a11" },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-CA" className={geist.variable} suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own fixed script, run before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
