import type { NextConfig } from "next";

// Round 1 rule: static frontend mockup only. `output: "export"` builds plain
// HTML/CSS/JS into /out, with no server, API routes or server actions.
// Cache Components and Partial Prefetching are not supported with static
// exports, so they stay off.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
