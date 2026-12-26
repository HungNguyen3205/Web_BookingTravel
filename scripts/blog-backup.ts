/**
 * Back up and restore the database (PGlite) together with the Blog Studio photos (folder blog-media).
 *
 *   npm run blog:backup                             → a new folder in ./tmp/blog-backups (stop the website / `npm run dev` first)
 *   npm run blog:backup -- --to D:/sao-luu          → the same, in a folder you choose
 *   npm run blog:backup -- --photos-only            → photos only; the website may keep running
 *   npm run blog:backup -- restore <folder>         → refuses when there is already data
 *   npm run blog:backup -- restore <folder> --replace   → the present data is renamed "…-truoc-khoi-phuc-<time>", never deleted
 *
 * Not included: photos kept on S3 (only their addresses are in the database; back up the bucket with your provider),
 * the .env file, and a PostgreSQL database (use pg_dump).
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseArgs } from "node:util";
import { createGunzip, createGzip } from "node:zlib";
import { PGlite } from "@electric-sql/pglite";
import { acquireDirLock } from "../src/db/dir-lock";
import { mediaDir } from "../src/lib/blog/storage";

type Part = { file: string; sha256: string; bytes: number };
type Manifest = { format: 1; createdAt: string; database: Part | null; photos: Part | null };

class Refused extends Error {}
const dbDir = resolve(process.env.PGLITE_DIR ?? "./data/pglite");
const photoDir = mediaDir();
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15); // 20261226-101500 (UTC)
const filled = (dir: string) => existsSync(dir) && readdirSync(dir).length > 0;
const size = (n: number) => (n < 1e6 ? `${Math.ceil(n / 1e3)} KB` : `${(n / 1e6).toFixed(1)} MB`);

/** `tar` reads and writes through pipes in the folder itself, so Windows drive letters never reach its command line. */
function tar(args: string[], cwd: string) {
  const child = spawn("tar", args, { cwd, stdio: ["pipe", "pipe", "inherit"] });
  const done = new Promise<void>((ok, fail) => child.on("error", fail).on("close", (code) => (code ? fail(new Error(`tar báo lỗi ${code}`)) : ok())));
  done.catch(() => {}); // awaited below; the pipe may fail first
  return { child, done };
}
const meter = () => {
  const hash = createHash("sha256");
  let bytes = 0;
  const stream = new Transform({ transform: (chunk, _, next) => (hash.update(chunk), (bytes += chunk.length), next(null, chunk)) });
  return { stream, result: () => ({ sha256: hash.digest("hex"), bytes }) };
};
async function pack(dir: string, out: string, file: string): Promise<Part> {
  const { child, done } = tar(["-cf", "-", "."], dir);
  child.stdin.end();
  const m = meter();
  await pipeline(child.stdout, createGzip(), m.stream, createWriteStream(join(out, file)));
  await done;
  return { file, ...m.result() };
}
async function verify(folder: string, part: Part) {
  const m = meter();
  await pipeline(createReadStream(join(folder, part.file)), m.stream, async (source) => {
    for await (const chunk of source) void chunk;
  });
  if (m.result().sha256 !== part.sha256) throw new Refused(`Tệp ${part.file} trong bản sao lưu bị hỏng hoặc đã bị sửa. Chưa thay đổi gì.`);
}
async function unpack(folder: string, part: Part, dir: string) {
  mkdirSync(dir, { recursive: true });
  const { child, done } = tar(["-xf", "-"], dir);
  child.stdout.resume();
  await pipeline(createReadStream(join(folder, part.file)), createGunzip(), child.stdin);
  await done;
}
function lock() {
  mkdirSync(dirname(dbDir), { recursive: true });
  process.env.PGLITE_LOCK_WAIT_MS ??= "2000";
  try {
    return acquireDirLock(dbDir);
  } catch {
    const pid = readFileSync(`${dbDir}.lock`, "utf8").split(" ")[0];
    throw new Refused(`Website hoặc một lệnh khác (tiến trình ${pid}) đang mở database ${dbDir}. Hãy tắt nó rồi chạy lại. Chưa thay đổi gì.`);
  }
}

/** Open the database once: proves that it is readable, and tells which photos the files do not cover. */
async function inspect(dir: string, photos: string) {
  const pg = new PGlite(dir);
  try {
    await pg.waitReady;
    const known = await pg.query<{ t: string | null }>("select to_regclass('public.media_assets')::text t");
    if (!known.rows[0].t) return { s3: 0, missing: [] as string[] };
    const { rows } = await pg.query<{ storage: string; key: string }>("select storage, storage_key key from media_assets where storage <> 'library'");
    return { s3: rows.filter((r) => r.storage === "s3").length, missing: rows.filter((r) => r.storage === "local" && ["lg", "sm"].some((s) => !existsSync(join(photos, `${r.key}-${s}.webp`)))).map((r) => r.key) };
  } finally {
    await pg.close();
  }
}

async function backup(to: string, photosOnly: boolean) {
  if (process.env.DATABASE_URL && !photosOnly) throw new Refused("Database đang là PostgreSQL: hãy sao lưu bằng pg_dump (ví dụ: pg_dump -Fc -f blog.dump \"$DATABASE_URL\"), rồi chạy lệnh này với --photos-only để lấy ảnh.");
  if (!photosOnly && !filled(dbDir)) throw new Refused(`Không thấy database ở ${dbDir}. Kiểm tra PGLITE_DIR.`);
  if (photosOnly && !filled(photoDir)) throw new Refused(`Chưa có ảnh nào ở ${photoDir}.`);
  const name = `blog-${stamp()}`;
  const [part, out] = [join(to, `${name}.part`), join(to, name)];
  if (existsSync(out)) throw new Refused("Vừa có một bản sao lưu trong giây này, hãy chạy lại.");
  const release = photosOnly ? () => {} : lock();
  try {
    if ([dbDir, photoDir].some((d) => `${to}${sep}`.startsWith(`${d}${sep}`))) throw new Refused("Thư mục chứa bản sao lưu không được nằm trong thư mục dữ liệu.");
    mkdirSync(part, { recursive: true });
    const manifest: Manifest = {
      format: 1,
      createdAt: new Date().toISOString(),
      database: photosOnly ? null : await pack(dbDir, part, "database.tgz"),
      photos: filled(photoDir) ? await pack(photoDir, part, "blog-media.tgz") : null,
    };
    writeFileSync(join(part, "manifest.json"), JSON.stringify(manifest, null, 2));
    renameSync(part, out); // a folder without ".part" is always complete
    console.log(`✓ Đã sao lưu vào ${out}`);
    console.log(`  Database: ${manifest.database ? size(manifest.database.bytes) : "KHÔNG có trong bản này (--photos-only)"}`);
    console.log(`  Ảnh blog: ${manifest.photos ? size(manifest.photos.bytes) : "chưa có ảnh nào trên máy này"}`);
    if (!photosOnly) {
      const found = await inspect(dbDir, photoDir).catch((e) => {
        throw new Error(`Bản sao lưu đã ghi, nhưng database KHÔNG mở được nên bản này có thể cũng hỏng: ${(e as Error).message}`);
      });
      if (found.s3) console.log(`! ${found.s3} ảnh nằm trên S3, KHÔNG có trong bản sao lưu này: hãy bật sao lưu/versioning của kho S3.`);
      if (found.missing.length) console.log(`! ${found.missing.length} ảnh có trong database nhưng đã thiếu tệp từ trước: ${found.missing.slice(0, 5).join(", ")}`);
    } else if (process.env.BLOG_STORAGE === "s3") console.log("! Ảnh trên S3 KHÔNG có trong bản sao lưu này.");
    console.log("  Tệp .env không được sao lưu. Bản sao lưu có mật khẩu đã băm và khóa kết nối: hãy cất ở nơi riêng tư, và chép một bản sang máy khác.");
  } catch (e) {
    rmSync(part, { recursive: true, force: true });
    throw e;
  } finally {
    release();
  }
}

async function restore(folder: string, replace: boolean) {
  const file = join(folder, "manifest.json");
  if (!existsSync(file)) throw new Refused(`${folder} không phải là một bản sao lưu đầy đủ (thiếu manifest.json).`);
  const m = JSON.parse(readFileSync(file, "utf8")) as Manifest;
  if (m.format !== 1) throw new Refused("Bản sao lưu này được tạo bằng phiên bản khác.");
  if (m.database && process.env.DATABASE_URL) throw new Refused("Máy này đang dùng PostgreSQL (DATABASE_URL), không khôi phục được database PGlite vào đó.");
  const parts = [
    { part: m.database, dir: dbDir },
    { part: m.photos, dir: photoDir },
  ].flatMap(({ part, dir }) => (part ? [{ part: { ...part, file: basename(part.file) }, dir }] : []));
  const present = parts.filter((p) => filled(p.dir)).map((p) => p.dir);
  if (present.length && !replace) throw new Refused(`Đã có dữ liệu ở:\n  ${present.join("\n  ")}\nMuốn thay bằng bản sao lưu, chạy lại và thêm --replace (dữ liệu hiện tại được đổi tên và giữ lại). Chưa thay đổi gì.`);
  const release = m.database ? lock() : () => {};
  const at = stamp();
  const fresh = (dir: string) => `${dir}-dang-khoi-phuc-${at}`;
  const old = (dir: string) => `${dir}-truoc-khoi-phuc-${at}`;
  const undo: (() => void)[] = [];
  try {
    for (const { part } of parts) await verify(folder, part);
    for (const { part, dir } of parts) await unpack(folder, part, fresh(dir));
    // the restored copy must open and be read in full before anything is swapped
    if (m.database) {
      const check = spawnSync(process.execPath, ["scripts/pglite-rescue.mjs", "--open", fresh(dbDir)], { encoding: "utf8" });
      if (!check.stdout.includes("RESCUE_OK")) throw new Refused(`Database trong bản sao lưu không mở được. Chưa thay đổi gì. ${check.stdout.trim()}`);
    }
    for (const { dir } of parts) {
      if (existsSync(dir)) {
        renameSync(dir, old(dir));
        undo.unshift(() => renameSync(old(dir), dir));
      }
      renameSync(fresh(dir), dir);
      undo.unshift(() => renameSync(dir, fresh(dir)));
    }
  } catch (e) {
    for (const back of undo) back();
    for (const { dir } of parts) rmSync(fresh(dir), { recursive: true, force: true });
    throw e;
  } finally {
    release();
  }
  console.log(`✓ Đã khôi phục bản ngày ${m.createdAt}:\n  ${parts.map((p) => p.dir).join("\n  ")}`);
  if (!m.database) console.log("! Bản này không có database: chỉ ảnh được khôi phục.");
  if (!m.photos) console.log("! Bản này không có ảnh blog: thư mục ảnh hiện tại được giữ nguyên.");
  const kept = parts.map((p) => old(p.dir)).filter((d) => existsSync(d));
  if (kept.length) console.log(`  Dữ liệu trước đó vẫn còn (tự xóa khi đã kiểm tra xong):\n  ${kept.join("\n  ")}`);
  if (m.database) console.log("  Nếu bản sao lưu cũ hơn mã nguồn: chạy tiếp npm run db:migrate.");
}

try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { to: { type: "string" }, replace: { type: "boolean" }, "photos-only": { type: "boolean" } } });
  const [command = "backup", folder] = positionals;
  if (command === "restore" && folder && statSync(folder, { throwIfNoEntry: false })?.isDirectory()) await restore(resolve(folder), !!values.replace);
  else if (command === "backup" && !folder) await backup(resolve(values.to ?? "./tmp/blog-backups"), !!values["photos-only"]);
  else throw new Refused(command === "restore" ? "Hãy ghi đúng thư mục bản sao lưu: npm run blog:backup -- restore <thư mục>" : "Lệnh đúng: npm run blog:backup [-- --to <thư mục>] hoặc npm run blog:backup -- restore <thư mục> [--replace]");
} catch (e) {
  console.error(`✗ ${(e as Error).message}`);
  process.exitCode = 1;
}
