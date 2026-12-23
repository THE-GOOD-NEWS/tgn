import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Good News",
    short_name: "The Good News",
    description:
      "Discover stories that matter, insights that inspire. Join our community of readers sharing positive stories.",
    start_url: "/en/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6EDDD",
    theme_color: "#F6EDDD",
    lang: "en",
    dir: "auto",
    categories: ["news", "lifestyle", "entertainment"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
