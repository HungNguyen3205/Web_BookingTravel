import type { NextConfig } from "next";

// Shared hosting (cPanel/CloudLinux) caps how many threads/processes one account may start;
// a default build spawns a worker per CPU and crashes there (uv_thread_create / SIGABRT).
// deploy.sh sets BUILD_CPUS=1 to build in a single process.
const lowResources = process.env.BUILD_CPUS
  ? { cpus: Number(process.env.BUILD_CPUS), workerThreads: false, webpackBuildWorker: false, memoryBasedWorkersCount: false }
  : {};

const nextConfig: NextConfig = {
  // Optional second dev server beside a running one (each `next dev` locks its own dist dir): NEXT_DIST_DIR=.next-alt
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // Self-contained build (cPanel/VPS): `node .next/standalone/server.js` (see README → Deploy).
  output: "standalone",
  // Native/WASM database drivers must stay as plain Node requires, not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: lowResources,
};

export default nextConfig;
