/** Starts the app on a throw-away database for the browser tests: node --import tsx tests/e2e/server.ts <folder>   (Ctrl+C or a file "stop" ends it) */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export const PORT = Number(process.env.E2E_PORT ?? 3457);
export const AI_PORT = PORT + 1000;

export async function startServer(folder: string) {
  const dir = resolve(folder);
  mkdirSync(dir, { recursive: true });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PGLITE_DIR: join(dir, "db"),
    BLOG_MEDIA_DIR: join(dir, "media"),
    DATABASE_URL: "",
    BLOG_STORAGE: "local",
    BLOG_WEBHOOK_ALLOW_LOCAL: "true",
    SITE_URL: "",
    NEXT_DIST_DIR: process.env.E2E_DIST ?? ".next-alt",
    NEXT_TELEMETRY_DISABLED: "1",
    // a pretend AI provider that the tests answer themselves
    BLOG_AI_PROVIDER: "openai",
    BLOG_AI_KEY: "test",
    BLOG_AI_MODEL: "mock",
    BLOG_AI_BASE_URL: `http://127.0.0.1:${AI_PORT}`,
    BLOG_AI_TIMEOUT_MS: "8000",
  };
  const file = join(dir, "data.json");
  if (!existsSync(file)) {
    const done = spawnSync(process.execPath, ["--import", "tsx", "tests/e2e/prepare.ts", file], { env, stdio: "inherit" });
    if (done.status !== 0) throw new Error("prepare failed");
  }
  const mode = process.env.E2E_MODE === "start" ? "start" : "dev";
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", mode, "-p", String(PORT)], { env: { ...env, NODE_ENV: mode === "start" ? "production" : "development" }, stdio: ["ignore", "inherit", "inherit"] });
  const base = `http://localhost:${PORT}`;
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${base}/admin/login`).then((r) => r.ok, () => false)) return { base, file, child };
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error("server did not start");
}
if (process.argv[1]?.endsWith("server.ts")) {
  const { child, base } = await startServer(process.argv[2] ?? "tmp/e2e");
  console.log(`ready ${base}`);
  const stop = () => (child.kill("SIGINT"), setTimeout(() => process.exit(0), 1500));
  process.on("SIGINT", stop);
  setInterval(() => existsSync(join(resolve(process.argv[2] ?? "tmp/e2e"), "stop")) && stop(), 1000);
}
