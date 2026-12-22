import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server output, used by the Docker image.
  output: "standalone",
  experimental: {
    serverActions: {
      // Saving a sampling sends every CSV sample at once (up to 2000, the import row cap). With the
      // ~14 form fields per sample a typical import is 1.1-1.4 MB, above the 1 MB default; the raw
      // CSV text is at most 2 MB, so 4 MB covers the worst reasonable case and stays bounded. Anything larger is
      // not sent at all (MAX_SAVE_BYTES in sampling-sync-queue.ts).
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
