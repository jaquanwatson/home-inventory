import type { MetadataRoute } from "next";

// Served at /manifest.webmanifest. Lets the app be installed to a phone's home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Home Inventory",
    short_name: "Inventory",
    description: "Catalog what you own, where it is, and what it's worth.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#2563eb",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Add item", url: "/items/new", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }],
  };
}
