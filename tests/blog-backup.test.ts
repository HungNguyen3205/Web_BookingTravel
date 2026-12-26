/** Backup, restore, sample data and the 0016 migration, run as the real commands on throw-away folders. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const root = mkdtempSync(join(tmpdir(), "blog-backup-"));
after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }));

const run = async (dir: string, script: string, args: string[] = [], extra: Record<string, string> = {}) => {
  const child = spawn(process.execPath, ["--import", "tsx", `scripts/${script}.ts`, ...args], {
    env: { ...process.env, DATABASE_URL: "", BLOG_STORAGE: "local", PGLITE_LOCK_WAIT_MS: "300", PGLITE_DIR: join(dir, "db"), BLOG_MEDIA_DIR: join(dir, "blog-media"), ...extra },
  });
  let out = "";
  child.stdout.setEncoding("utf8").on("data", (d) => (out += d));
  child.stderr.setEncoding("utf8").on("data", (d) => (out += d));
  const code = await new Promise<number | null>((done) => child.on("close", done));
  return { code, out };
};
const query = async <T>(dir: string, sql: string) => {
  const pg = new PGlite(join(dir, "db"));
  try {
    return (await pg.query<T>(sql)).rows;
  } finally {
    await pg.close();
  }
};
/** name → content of every file below a folder */
const files = (dir: string) =>
  Object.fromEntries((readdirSync(dir, { recursive: true }) as string[]).filter((f) => statSync(join(dir, f)).isFile()).sort().map((f) => [f, readFileSync(join(dir, f)).toString("base64")]));
const only = (dir: string) => join(dir, readdirSync(dir)[0]);

describe("sao lưu", { concurrency: true }, () => {
test("dữ liệu mẫu, sao lưu, mất dữ liệu, khôi phục, xóa dữ liệu mẫu", async () => {
  const dir = join(root, "main");
  const out = join(root, "backups");
  assert.equal((await run(dir, "migrate")).code, 0);
  const demo = await run(dir, "blog-seed-demo");
  assert.equal(demo.code, 0, demo.out);
  const sql = "select title, status, content_json from articles order by title";
  const before = await query<{ title: string }>(dir, sql);
  assert.deepEqual(before.map((a) => a.title), ["[MẪU] Bài của khách hàng khác", "[MẪU] Bài đang viết dở", "[MẪU] Chuẩn bị gì cho kỳ nghỉ biển cùng gia đình"]);
  const photos = files(join(dir, "blog-media"));
  assert.equal(Object.keys(photos).length, 6);

  const made = await run(dir, "blog-backup", ["--to", out]);
  assert.equal(made.code, 0, made.out);
  const folder = only(out);
  assert.deepEqual(readdirSync(folder).sort(), ["blog-media.tgz", "database.tgz", "manifest.json"]);
  assert.ok(!existsSync(join(dir, "db.lock")), "khóa được trả lại");

  // data present: nothing happens without --replace
  const no = await run(dir, "blog-backup", ["restore", folder]);
  assert.equal(no.code, 1);
  assert.match(no.out, /--replace/);

  // a damaged photo folder and a changed database
  await query(dir, "delete from articles");
  rmSync(join(dir, "blog-media", "mau-khach-san"), { recursive: true });
  const back = await run(dir, "blog-backup", ["restore", folder, "--replace"]);
  assert.equal(back.code, 0, back.out);
  assert.deepEqual(await query(dir, sql), before);
  assert.deepEqual(files(join(dir, "blog-media")), photos);
  assert.equal(readdirSync(dir).filter((f) => f.includes("-truoc-khoi-phuc-")).length, 2, "dữ liệu trước đó được giữ lại");
  assert.equal(readdirSync(dir).filter((f) => f.includes("-dang-khoi-phuc-")).length, 0);

  // a new, empty machine
  const other = join(root, "other");
  const moved = await run(other, "blog-backup", ["restore", folder]);
  assert.equal(moved.code, 0, moved.out);
  assert.deepEqual(await query(other, sql), before);
  assert.deepEqual(files(join(other, "blog-media")), photos);

  // a changed archive is refused and nothing is touched
  const bad = join(root, "bad");
  cpSync(folder, bad, { recursive: true });
  const bytes = readFileSync(join(bad, "database.tgz"));
  bytes[bytes.length >> 1] ^= 255;
  writeFileSync(join(bad, "database.tgz"), bytes);
  const list = readdirSync(other).sort();
  const refused = await run(other, "blog-backup", ["restore", bad, "--replace"]);
  assert.equal(refused.code, 1);
  assert.match(refused.out, /bị hỏng/);
  assert.deepEqual(readdirSync(other).sort(), list);
  assert.deepEqual(await query(other, sql), before);

  // S3 photos and lost files are named, not passed over
  await query(other, "update media_assets set storage = 's3' where id = (select id from media_assets limit 1)");
  rmSync(join(other, "blog-media"), { recursive: true });
  const warned = await run(other, "blog-backup", ["--to", join(root, "backups-s3")]);
  assert.equal(warned.code, 0, warned.out);
  assert.match(warned.out, /1 ảnh nằm trên S3/);
  assert.match(warned.out, /2 ảnh có trong database nhưng đã thiếu tệp/);

  const removed = await run(dir, "blog-seed-demo", ["--remove"]);
  assert.equal(removed.code, 0, removed.out);
  assert.deepEqual(await query(dir, "select id from sites"), [{ id: "danang-driver-guide" }]);
  assert.deepEqual(await query(dir, "select id from users"), []);
  assert.deepEqual(await query(dir, "select id from media_assets"), []);
  assert.deepEqual(files(join(dir, "blog-media")), {});
});

test("từ chối khi website đang mở database; --photos-only vẫn chạy", async () => {
  const dir = join(root, "busy");
  mkdirSync(join(dir, "db"), { recursive: true });
  mkdirSync(join(dir, "blog-media", "s"), { recursive: true });
  writeFileSync(join(dir, "db", "PG_VERSION"), "17");
  writeFileSync(join(dir, "blog-media", "s", "a-lg.webp"), "ảnh");
  const holder = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"]);
  try {
    writeFileSync(join(dir, "db.lock"), `${holder.pid} now test\n`);
    const out = join(root, "busy-out");
    const no = await run(dir, "blog-backup", ["--to", out]);
    assert.equal(no.code, 1);
    assert.match(no.out, new RegExp(`tiến trình ${holder.pid}`));
    assert.ok(!existsSync(out));
    const photos = await run(dir, "blog-backup", ["--photos-only", "--to", out]);
    assert.equal(photos.code, 0, photos.out);
    assert.match(photos.out, /KHÔNG có trong bản này/);
    assert.deepEqual(readdirSync(only(out)).sort(), ["blog-media.tgz", "manifest.json"]);
    assert.ok(existsSync(join(dir, "db.lock")), "không đụng vào khóa của người khác");
  } finally {
    holder.kill();
  }
  const pg = await run(dir, "blog-backup", ["--to", join(root, "pg-out")], { DATABASE_URL: "postgres://x" });
  assert.equal(pg.code, 1);
  assert.match(pg.out, /pg_dump/);
});

test("migration 0016 chạy trên database đã có bài viết cũ, giữ nguyên bài", async () => {
  const dir = join(root, "old");
  mkdirSync(dir, { recursive: true });
  const folder = join(root, "drizzle-0015");
  cpSync("drizzle", folder, { recursive: true });
  const journal = join(folder, "meta", "_journal.json");
  const j = JSON.parse(readFileSync(journal, "utf8")) as { entries: { idx: number }[] };
  writeFileSync(journal, JSON.stringify({ ...j, entries: j.entries.filter((e) => e.idx <= 15) }));
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const pg = new PGlite(join(dir, "db"));
  await migrate(drizzle(pg), { migrationsFolder: folder });
  await pg.close();
  assert.deepEqual(await query(dir, "select to_regclass('public.articles')::text t"), [{ t: null }]);
  await query(dir, "insert into users (id, username, password_hash, role) values ('u-cu', 'u-cu', 'x', 'marketing')");
  const columns = await query<{ c: string; t: string }>(dir, "select column_name c, data_type t from information_schema.columns where table_name = 'posts' and is_nullable = 'NO' and column_default is null");
  const names = columns.map((c) => c.c);
  await query(dir, `insert into posts (${names.join()}) values (${columns.map(({ c, t }) => (t.startsWith("timestamp") ? "now()" : t === "integer" ? "0" : t === "jsonb" ? "'{}'" : `'bai-cu-${c}'`)).join()})`);
  const posts = await query(dir, "select * from posts");
  assert.equal(posts.length, 1);
  const up = await run(dir, "migrate");
  assert.equal(up.code, 0, up.out);
  assert.deepEqual(await query(dir, "select * from posts"), posts);
  assert.deepEqual(await query(dir, "select id from users where id = 'u-cu'"), [{ id: "u-cu" }]);
  assert.deepEqual(await query(dir, "select id, is_home from sites"), [{ id: "danang-driver-guide", is_home: true }]);
  assert.equal((await run(dir, "migrate")).code, 0, "chạy lại không lỗi");
});
});
