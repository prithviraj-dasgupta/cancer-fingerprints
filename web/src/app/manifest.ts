import type { MetadataRoute } from "next";

// Lets phones install the site as an app (Add to Home Screen): full screen, own icon, no browser bar.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cancer Fingerprints",
    short_name: "Fingerprints",
    description: "See what damaged the DNA in real tumours. For learning only.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["education", "science"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
