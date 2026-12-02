import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Photos are resized on the phone before upload (~0.3-1 MB each), but allow a few
      // full-size fallbacks per submit. Per-file limits are enforced in src/server/photos/storage.ts.
      bodySizeLimit: "40mb",
    },
  },
};

export default nextConfig;
