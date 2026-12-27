import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Sisain",
    short_name: "Sisain",
    lang: "id",
    start_url: "/app",
    // Mencakup /auth/callback, supaya kembali dari Google tetap di dalam app yang terpasang.
    scope: "/",
    display: "standalone",
    theme_color: "#1e6fd9",
    background_color: "#f4f6f9",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
