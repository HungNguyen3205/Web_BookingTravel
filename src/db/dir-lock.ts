import { closeSync, openSync, readFileSync, unlinkSync, writeSync } from "node:fs";

/**
 * Cross-process lock for a PGlite data directory.
 *
 * PGlite is Postgres in a single process with no postmaster: nothing stops a second process (a second LiteSpeed
 * instance of the app, a db script run while the site is up) from opening the same directory. Two writers overwrite
 * each other's write-ahead log and checkpoint, and the directory no longer opens: "PGlite failed to initialize
 * properly" (the live site, 2026-12-12).
 *
 * The lock is a file `<dir>.lock` holding the owner's pid, created with O_EXCL. A lock whose pid is no longer
 * running (process killed, server rebooted) is taken over. A live owner is waited for up to PGLITE_LOCK_WAIT_MS
 * (default 10 s); after that this process gives up with an error instead of touching the directory: the request
 * fails, the data stays safe, and the next request tries again.
 */
const sleeper = new Int32Array(new SharedArrayBuffer(4));
const pause = (ms: number) => Atomics.wait(sleeper, 0, 0, ms);

function alive(pid: number) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // EPERM: the process exists but belongs to another user, so it is alive
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

function ownerOf(file: string) {
  try {
    return Number(readFileSync(file, "utf8").trim().split(/\s+/)[0]);
  } catch {
    return NaN; // vanished or half-written: retry
  }
}

/** Take the lock (blocking), returning a function that releases it. The lock is also released when the process exits. */
export function acquireDirLock(dir: string): () => void {
  const file = `${dir}.lock`;
  const waitMs = Number(process.env.PGLITE_LOCK_WAIT_MS ?? 10_000);
  const deadline = Date.now() + waitMs;
  for (;;) {
    try {
      const fd = openSync(file, "wx");
      writeSync(fd, `${process.pid} ${new Date().toISOString()} ${process.argv.slice(1).join(" ")}\n`);
      closeSync(fd);
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
    const owner = ownerOf(file);
    if (owner === process.pid) break; // already ours (module loaded twice in one process)
    if (Number.isFinite(owner) && !alive(owner)) {
      // stale lock from a process that died without releasing it
      try {
        if (ownerOf(file) === owner) unlinkSync(file);
      } catch {
        /* someone else removed it first */
      }
      continue;
    }
    if (Date.now() >= deadline) {
      throw new Error(`PGlite database ${dir} is in use by process ${owner} (lock file ${file}); refusing to open it a second time.`);
    }
    pause(200);
  }

  let held = true;
  const release = () => {
    if (!held) return;
    held = false;
    process.off("exit", release);
    try {
      if (ownerOf(file) === process.pid) unlinkSync(file);
    } catch {
      /* already gone */
    }
  };
  process.on("exit", release);
  return release;
}
