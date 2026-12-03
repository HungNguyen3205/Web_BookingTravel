import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained build (cPanel/VPS): `node .next/standalone/server.js` (see README → Deploy).
  output: "standalone",
  // Native/WASM database drivers must stay as plain Node requires, not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
