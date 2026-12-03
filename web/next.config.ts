import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained build for the VPS: `node .next/standalone/server.js` (see README → Deploy).
  output: "standalone",
  // Native/WASM database drivers must stay as plain Node requires, not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  cacheComponents: true,
  partialPrefetching: true,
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
