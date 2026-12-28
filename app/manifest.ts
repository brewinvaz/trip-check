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
      { src: "/icons/streetcar-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/streetcar-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/streetcar-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
