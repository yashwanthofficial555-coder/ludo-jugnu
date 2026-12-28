import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ludo Jugnu",
    short_name: "Ludo Jugnu",
    description: "A festive Ludo game for one screen or online.",
    start_url: "/",
    display: "standalone",
    background_color: "#140d33",
    theme_color: "#140d33",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
