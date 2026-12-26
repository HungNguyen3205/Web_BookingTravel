import type { ArticleSeo } from "@/lib/blog/types";
import type { DocNode } from "@/lib/blog/doc";
import { ApiError, messageOf } from "../client";

/** What the editor owns of an article. slug: undefined = the person has not touched it. */
export type Fields = { title: string; excerpt: string; contentJson: DocNode; coverAssetId: string | null; category: string; tags: string[]; author: string; seo: ArticleSeo; slug?: string };
export type SaveState =
  | { kind: "saved" }
  | { kind: "dirty" }
  | { kind: "saving" }
  | { kind: "error"; message: string }
  | { kind: "conflict"; version: number; by: string | null; at: string };
export type SaveMode = "auto" | "manual" | "overwrite";
export type Backup = { version: number; at: string; fields: Fields };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The trailing empty paragraph the editor keeps for typing is not a change of the article. */
const essence = (v: unknown) => {
  const d = v as DocNode | undefined;
  if (d?.type !== "doc") return JSON.stringify(v);
  const content = [...(d.content ?? [])];
  while (content.length > 1 && content.at(-1)!.type === "paragraph" && !content.at(-1)!.content) content.pop();
  return JSON.stringify(content);
};
export function changes(from: Fields, to: Fields): Partial<Fields> {
  const out: Partial<Fields> = {};
  for (const k of Object.keys(to) as (keyof Fields)[]) if (essence(to[k]) !== essence(from[k])) Object.assign(out, { [k]: to[k] });
  return out;
}

/**
 * Autosave of one article. "saved" is only ever set after the server confirmed exactly what is on screen; until then a copy
 * stays in this browser. One request at a time, so a slow older save can never land after a newer one.
 */
export class Saver<Reply extends { version: number }> {
  state: SaveState = { kind: "saved" };
  version: number;
  private confirmed: Fields;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private backupTimer: ReturnType<typeof setTimeout> | null = null;
  private busy: Promise<boolean> | null = null;
  private fails = 0;
  private closed = false;
  private listeners = new Set<() => void>();
  constructor(
    private o: {
      id: string;
      version: number;
      read: () => Fields;
      send: (version: number, mode: SaveMode, fields: Partial<Fields>) => Promise<Reply>;
      saved: (reply: Reply) => void;
      store: Store | null;
      delay?: number;
    },
  ) {
    this.version = o.version;
    this.confirmed = structuredClone(o.read());
  }
  subscribe = (fn: () => void) => (this.listeners.add(fn), () => void this.listeners.delete(fn));
  get = () => this.state;
  private set(state: SaveState) {
    this.state = state;
    this.listeners.forEach((fn) => fn());
  }
  private get key() {
    return `dbs:unsaved:${this.o.id}`;
  }
  get dirty() {
    return Object.keys(changes(this.confirmed, this.o.read())).length > 0;
  }

  /** something may have changed */
  touch() {
    if (this.closed || this.state.kind === "conflict") return this.backup();
    if (!this.dirty) {
      if (this.state.kind === "dirty") this.settle();
      return;
    }
    if (this.state.kind !== "saving") this.set({ kind: "dirty" });
    this.backup();
    this.later(this.o.delay ?? 1200);
  }
  private later(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), ms);
  }
  private backup() {
    if (this.backupTimer) return;
    this.backupTimer = setTimeout(() => {
      this.backupTimer = null;
      if (this.dirty) this.write();
    }, 300);
  }
  private write() {
    try {
      this.o.store?.setItem(this.key, JSON.stringify({ version: this.version, at: new Date().toISOString(), fields: this.o.read() } satisfies Backup));
    } catch {
      // storage full or blocked: the page still holds the text
    }
  }
  private settle() {
    if (this.backupTimer) clearTimeout(this.backupTimer);
    this.backupTimer = null;
    this.forget();
    this.set({ kind: "saved" });
  }
  /** a copy left behind by a closed tab or a crash, when it differs from what the server has */
  recover(): Backup | null {
    try {
      const b = JSON.parse(this.o.store?.getItem(this.key) ?? "null") as Backup | null;
      if (b?.fields?.contentJson && Object.keys(changes(this.confirmed, { ...this.confirmed, ...b.fields })).length) return b;
      this.forget();
    } catch {
      // unreadable copy
    }
    return null;
  }
  forget() {
    try {
      this.o.store?.removeItem(this.key);
    } catch {
      // storage blocked
    }
  }

  /** Save until the server holds what is on screen. false = it does not (see state). */
  async flush(mode: SaveMode = "auto"): Promise<boolean> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    while (this.busy) await this.busy;
    if (this.closed) return false;
    if (this.state.kind === "conflict" && mode !== "overwrite") return false;
    this.busy = this.run(mode).finally(() => (this.busy = null));
    return this.busy;
  }
  private async run(mode: SaveMode): Promise<boolean> {
    for (let first = true; ; first = false) {
      const now = structuredClone(this.o.read());
      const fields = changes(this.confirmed, now);
      if (!Object.keys(fields).length && !(first && mode !== "auto")) {
        this.settle();
        return true;
      }
      const version = mode === "overwrite" && this.state.kind === "conflict" ? this.state.version : this.version;
      this.set({ kind: "saving" });
      try {
        // after a conflict everything is sent, so the result is exactly what the person sees
        const reply = await this.o.send(version, first ? mode : "auto", mode === "overwrite" && first ? now : fields);
        if (this.closed) return false;
        this.version = reply.version;
        this.confirmed = now;
        this.fails = 0;
        this.o.saved(reply);
      } catch (e) {
        if (this.closed) return false;
        this.write();
        if (e instanceof ApiError && e.code === "version_conflict") {
          this.set({ kind: "conflict", version: Number(e.extra.version), by: (e.extra.updatedBy as string) ?? null, at: String(e.extra.updatedAt ?? "") });
          return false;
        }
        this.set({ kind: "error", message: messageOf(e) });
        // keep trying by itself only when waiting can help
        if (e instanceof ApiError && (e.status === 0 || e.status >= 500 || e.status === 429)) this.later(Math.min(60_000, 3000 * 2 ** this.fails++));
        return false;
      }
    }
  }
  /** another call (publish, submit…) changed the version */
  adopt(version: number) {
    this.version = version;
  }
  close() {
    if (this.dirty) this.write();
    this.closed = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.backupTimer) clearTimeout(this.backupTimer);
  }
}
