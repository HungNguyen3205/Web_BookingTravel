import { mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Disk copy of the photos and videos stored in the database, so a visitor's request is a file read instead of a
 * PGlite query (slow on the 1-CPU host, and a video used to cost one query per 2 MB piece).
 * Ids are content hashes: a cached file never goes stale. It sits beside the database (outside the app folder),
 * so it survives every deploy. Override with MEDIA_CACHE_DIR.
 */
const DIR = process.env.MEDIA_CACHE_DIR ?? join(dirname(process.env.PGLITE_DIR ?? "./data/pglite"), "media-cache");
const path = (name: string) => join(DIR, name);

export async function readCached(name: string): Promise<Uint8Array | null> {
  try {
    return new Uint8Array(await readFile(path(name)));
  } catch {
    return null;
  }
}

/** Size of a cached file, or null when it is not on disk (yet). */
export async function cachedSize(name: string): Promise<number | null> {
  try {
    return (await stat(path(name))).size;
  } catch {
    return null;
  }
}

/** Bytes [start, end] of a cached file. */
export async function readCachedRange(name: string, start: number, end: number): Promise<Uint8Array | null> {
  let handle;
  try {
    handle = await open(path(name), "r");
    const buffer = new Uint8Array(end - start + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.byteLength, start);
    return buffer.subarray(0, bytesRead);
  } catch {
    return null;
  } finally {
    await handle?.close();
  }
}

/**
 * Write a file in pieces (each piece fetched by `next`, which returns null at the end), then move it into place,
 * so a half-written file is never served. Best effort: a failure only means the next request reads the database.
 */
const writing = new Map<string, Promise<void>>();
// one copy at a time: PGlite answers one query at a time, and visitors' requests must not wait behind 20 clips
let queue: Promise<void> = Promise.resolve();
export function cacheInPieces(name: string, next: (offset: number) => Promise<Uint8Array | null>, { queued = true } = {}) {
  if (writing.has(name)) return writing.get(name)!;
  const write = async () => {
    const tmp = path(`${name}.${process.pid}.tmp`);
    try {
      await mkdir(DIR, { recursive: true });
      const handle = await open(tmp, "w");
      try {
        let offset = 0;
        for (let piece = await next(0); piece && piece.byteLength; piece = await next(offset)) {
          await handle.write(piece, 0, piece.byteLength, offset);
          offset += piece.byteLength;
        }
      } finally {
        await handle.close();
      }
      await rename(tmp, path(name));
    } catch {
      await rm(tmp, { force: true }).catch(() => {});
    } finally {
      writing.delete(name);
    }
  };
  const job = queued ? (queue = queue.then(write)) : write();
  writing.set(name, job);
  return job;
}

/** A photo is already in memory: write it at once, without waiting behind the video copies. */
export const cacheFile = (name: string, bytes: Uint8Array) => cacheInPieces(name, async (offset) => (offset === 0 ? bytes : null), { queued: false });

/** Remove the disk copies of deleted photos / videos (their URLs must stop working). */
export async function dropCached(names: string[]) {
  await Promise.all(names.map((n) => rm(path(n), { force: true }).catch(() => {})));
}
