/**
 * Rescue a PGlite data directory that no longer starts with
 *   FATAL: could not locate a valid checkpoint record
 * (two processes had the directory open at once, and one wrote over the other's last checkpoint).
 *
 *   node scripts/pglite-rescue.mjs <broken-dir> <new-dir>
 *
 * The broken directory is only read. A copy is made at <new-dir>; the write-ahead log in the copy is searched for
 * older checkpoint records that are still intact, and Postgres is told (through a `backup_label` file, the same
 * mechanism a restored backup uses) to start from one of them and replay the log from there. Every table is then
 * read in full to prove the result is usable. Nothing is swapped into place: do that by hand after checking the counts.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SEG = 16 * 1024 * 1024;
const PAGE = 8192;
const HEADER = 24; // XLogRecord header; also the short page header

/* ---------- child mode: open one directory and read every table ---------- */
if (process.argv[2] === "--open") {
  const { PGlite } = await import("@electric-sql/pglite");
  try {
    const db = new PGlite(process.argv[3], { debug: process.env.RESCUE_DEBUG ? 1 : 0 });
    await db.waitReady;
    const tables = await db.query("select schemaname s, tablename t from pg_tables where schemaname not in ('pg_catalog','information_schema') order by 1, 2");
    const counts = {};
    for (const { s, t } of tables.rows) {
      // count(col::text) would detoast; a plain full scan is enough to touch every page of the table
      const r = await db.query(`select count(*)::int n from "${s}"."${t}"`);
      counts[`${s === "public" ? "" : s + "."}${t}`] = r.rows[0].n;
    }
    await db.query("checkpoint");
    await db.close();
    console.log("RESCUE_OK " + JSON.stringify(counts));
    process.exit(0);
  } catch (e) {
    console.log("RESCUE_FAIL " + (e?.message ?? e));
    process.exit(1);
  }
}

/* ---------- CRC-32C, as Postgres computes it for WAL records ---------- */
const TABLE = new Uint32Array(256).map((_, i) => {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0x82f63b78 : c >>> 1;
  return c >>> 0;
});
function crc32c(crc, buf) {
  for (const b of buf) crc = TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return crc >>> 0;
}

/** `n` bytes of the record stream starting at `off` in a segment, stepping over the header of the next page. */
function streamBytes(seg, off, n) {
  const out = Buffer.alloc(n);
  let got = 0;
  while (got < n) {
    if (off >= seg.length) return null;
    const room = PAGE - (off % PAGE);
    const take = Math.min(room, n - got);
    seg.copy(out, got, off, off + take);
    got += take;
    off += take;
    if (got < n) {
      if (off >= seg.length) return null;
      off += seg.readUInt16LE(off + 2) & 2 ? 40 : HEADER; // XLP_LONG_HEADER
    }
  }
  return out;
}

const lsnText = (lsn) => `${(lsn >> 32n).toString(16).toUpperCase()}/${(lsn & 0xffffffffn).toString(16).toUpperCase()}`;

/** Every intact checkpoint record in the directory's WAL, newest first. */
function findCheckpoints(dir) {
  const wal = join(dir, "pg_wal");
  const found = [];
  for (const name of readdirSync(wal).filter((f) => /^[0-9A-F]{24}$/.test(f)).sort()) {
    const seg = readFileSync(join(wal, name));
    if (seg.length !== SEG) continue;
    const base = (BigInt(parseInt(name.slice(8, 16), 16)) << 32n) | (BigInt(parseInt(name.slice(16), 16)) * BigInt(SEG));
    // a recycled segment still holds the pages of an older one: its first page says which address it was written for
    if (seg.readBigUInt64LE(8) !== base) continue;
    for (let off = 0; off + HEADER <= SEG; off += 8) {
      const len = seg.readUInt32LE(off);
      // XLOG resource manager (0), shutdown (0x00) or online (0x10) checkpoint
      if (len < 100 || len > 200 || seg[off + 17] !== 0 || (seg[off + 16] !== 0x00 && seg[off + 16] !== 0x10)) continue;
      if (off % PAGE < (off < PAGE ? 40 : HEADER)) continue; // inside a page header
      const rec = streamBytes(seg, off, len);
      if (!rec || rec[HEADER] !== 0xff || rec[HEADER + 1] !== len - HEADER - 2) continue;
      const crc = crc32c(crc32c(0xffffffff, rec.subarray(HEADER)), rec.subarray(0, 20)) ^ 0xffffffff;
      if (crc >>> 0 !== rec.readUInt32LE(20)) continue;
      const pageAddr = seg.readBigUInt64LE(off - (off % PAGE) + 8);
      if (pageAddr !== base + BigInt(off - (off % PAGE))) continue; // stale page of a recycled segment
      found.push({ lsn: base + BigInt(off), redo: rec.readBigUInt64LE(HEADER + 2), tli: rec.readUInt32LE(HEADER + 10), shutdown: rec[16] === 0, file: name });
    }
  }
  return found.sort((a, b) => (a.lsn < b.lsn ? 1 : -1));
}

/* ---------- main ---------- */
const [from, to] = process.argv.slice(2);
if (!from || !to) {
  console.error("Usage: node scripts/pglite-rescue.mjs <broken-dir> <new-dir>");
  process.exit(2);
}
if (!existsSync(join(from, "global", "pg_control"))) throw new Error(`${from} is not a PGlite data directory`);
if (existsSync(to)) throw new Error(`${to} already exists — pick a new name`);

const self = fileURLToPath(import.meta.url);
const open = (dir) => {
  const r = spawnSync(process.execPath, [self, "--open", dir], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const line = (r.stdout ?? "").split("\n").find((l) => l.startsWith("RESCUE_")) ?? "RESCUE_FAIL (no answer)";
  const why = `${r.stdout ?? ""}${r.stderr ?? ""}`.split("\n").filter((l) => /FATAL|PANIC/.test(l)).pop();
  return { ok: line.startsWith("RESCUE_OK"), counts: line.startsWith("RESCUE_OK") ? JSON.parse(line.slice(10)) : null, why: why ?? line };
};

const control = readFileSync(join(from, "global", "pg_control"));
console.log(`pg_control points at checkpoint ${lsnText(control.readBigUInt64LE(32))}`);
const candidates = findCheckpoints(from);
console.log(`Intact checkpoint records in the WAL: ${candidates.length}`);
for (const c of candidates.slice(0, 8)) console.log(`  ${lsnText(c.lsn)}  ${c.shutdown ? "shutdown" : "online  "}  redo ${lsnText(c.redo)}`);
if (!candidates.length) {
  console.log("✗ No intact checkpoint left in the WAL — this tool cannot help; restore a backup.");
  process.exit(1);
}

for (const [i, c] of candidates.slice(0, 12).entries()) {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  rmSync(join(to, "postmaster.pid"), { force: true });
  const redoFile = c.file.slice(0, 8) + (c.redo >> 32n).toString(16).toUpperCase().padStart(8, "0") + ((c.redo & 0xffffffffn) / BigInt(SEG)).toString(16).toUpperCase().padStart(8, "0");
  writeFileSync(join(to, "backup_label"), `START WAL LOCATION: ${lsnText(c.redo)} (file ${redoFile})\nCHECKPOINT LOCATION: ${lsnText(c.lsn)}\nSTART TIMELINE: ${c.tli}\n`);
  process.stdout.write(`Try ${i + 1}: start from checkpoint ${lsnText(c.lsn)} … `);
  const first = open(to);
  if (!first.ok) {
    console.log(`no (${first.why.trim()})`);
    continue;
  }
  // a second, ordinary start proves the directory now stands on its own
  const second = open(to);
  if (!second.ok) {
    console.log(`opened once, but not again (${second.why.trim()})`);
    continue;
  }
  console.log("opened.");
  console.log(`\n✓ Rescued copy: ${to}`);
  console.log("Rows per table:");
  for (const [t, n] of Object.entries(second.counts)) console.log(`  ${t.padEnd(28)} ${n}`);
  process.exit(0);
}
rmSync(to, { recursive: true, force: true });
console.log("✗ None of the checkpoints gave a database that starts — restore a backup.");
process.exit(1);
