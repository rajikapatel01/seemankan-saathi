import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every screen shows live, per-officer case data, so nothing is prerendered
  // or cached: Cache Components is deliberately left off.
  serverExternalPackages: ["@electric-sql/pglite"],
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
