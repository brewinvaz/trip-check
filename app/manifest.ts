import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Trip Check",
    short_name: "Trip Check",
    description: "Is my trip okay right now? Live answers for your TTC commute.",
    lang: "en-CA",
    start_url: "/",
    display: "standalone",
    background_color: "#e9eef5",
    theme_color: "#e9eef5",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
