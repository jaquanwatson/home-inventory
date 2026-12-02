import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see Dockerfile).
  output: "standalone",
  async headers() {
    return [
      {
        // Browsers must always re-check the service worker so updates roll out.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: {
      // Photos are resized on the phone before upload (~0.3-1 MB each), but allow a few
      // full-size fallbacks per submit. Per-file limits are enforced in src/server/photos/storage.ts.
      bodySizeLimit: "40mb",
    },
  },
};

export default nextConfig;
