import type { Editor } from "@tiptap/core";
import type { AssetView } from "@/lib/blog/types";
import { findSlot, patchSlot, removeSlot, slots } from "./commands";

/**
 * Photo uploads of one open article. The photo's place is already in the document before the upload starts; when it finishes,
 * only that place is filled in. If the place is gone (deleted, undone, or the article was closed) nothing is inserted.
 */
export type UploadTask = { slotId: string; file: File; preview: string; status: "waiting" | "uploading" | "failed" | "done"; progress: number; error: string; /** swap an existing photo */ replace: boolean; /** the place was made for this file */ created: boolean; asset?: AssetView };
export type SendFile = (file: File, progress: (share: number) => void, signal: AbortSignal) => Promise<AssetView>;
const AT_ONCE = 3;

export class Uploads {
  private tasks = new Map<string, UploadTask>();
  private running = new Map<string, AbortController>();
  private listeners = new Set<() => void>();
  private snapshot: ReadonlyMap<string, UploadTask> = new Map();
  private closed = false;
  constructor(
    private editor: () => Editor | null,
    private send: SendFile,
    private onAsset: (asset: AssetView) => void,
  ) {}

  subscribe = (fn: () => void) => (this.listeners.add(fn), () => void this.listeners.delete(fn));
  get = () => this.snapshot;
  private changed() {
    this.snapshot = new Map(this.tasks);
    this.listeners.forEach((fn) => fn());
  }
  private set(slotId: string, patch: Partial<UploadTask>) {
    const t = this.tasks.get(slotId);
    if (!t) return;
    this.tasks.set(slotId, { ...t, ...patch });
    this.changed();
  }
  private live(slotId: string) {
    const editor = this.editor();
    return !this.closed && editor && !editor.isDestroyed ? findSlot(editor.state.doc, slotId) : null;
  }

  add(files: { slotId: string; file: File; replace?: boolean; created?: boolean }[]) {
    for (const { slotId, file, replace = false, created = false } of files) {
      this.running.get(slotId)?.abort();
      this.running.delete(slotId);
      this.release(slotId);
      this.tasks.set(slotId, { slotId, file, replace, created, preview: URL.createObjectURL(file), status: "waiting", progress: 0, error: "" });
    }
    this.changed();
    this.next();
  }
  retry(slotId: string) {
    this.set(slotId, { status: "waiting", progress: 0, error: "" });
    this.next();
  }
  /** Stop the upload. A place made for this file goes away with it; an existing place or photo stays as it was. */
  cancel(slotId: string) {
    const task = this.tasks.get(slotId);
    this.running.get(slotId)?.abort();
    this.running.delete(slotId);
    this.release(slotId);
    this.tasks.delete(slotId);
    this.changed();
    const editor = this.editor();
    if (task?.created && this.live(slotId)) editor!.commands.command(({ tr }) => removeSlot(tr, slotId));
    this.next();
  }
  /** uploads not finished whose place is still in the article */
  pending() {
    return [...this.tasks.values()].filter((t) => t.status !== "done" && this.live(t.slotId)).length;
  }
  private release(slotId: string) {
    const t = this.tasks.get(slotId);
    if (t) URL.revokeObjectURL(t.preview);
  }

  private next() {
    if (this.closed) return;
    for (const t of this.tasks.values()) {
      if (this.running.size >= AT_ONCE) return;
      if (t.status === "waiting" && !this.running.has(t.slotId)) void this.run(t.slotId);
    }
  }
  private async run(slotId: string) {
    const stop = new AbortController();
    this.running.set(slotId, stop);
    this.set(slotId, { status: "uploading" });
    const file = this.tasks.get(slotId)!.file;
    try {
      const asset = await this.send(file, (progress) => !stop.signal.aborted && this.set(slotId, { progress }), stop.signal);
      if (stop.signal.aborted || this.closed) return;
      this.onAsset(asset);
      this.set(slotId, { status: "done", asset, progress: 1 });
      if (this.tasks.get(slotId)?.replace) {
        const editor = this.editor();
        // a swap is the person's own edit: it can be undone
        if (this.live(slotId)) editor!.commands.command(({ tr }) => patchSlot(tr, slotId, { assetId: asset.id, hint: "" }));
      } else this.fill();
    } catch (error) {
      if (stop.signal.aborted || this.closed) return;
      this.set(slotId, { status: "failed", error: error instanceof Error ? error.message : "Tải ảnh chưa thành công." });
    } finally {
      if (this.running.get(slotId) === stop) this.running.delete(slotId);
      this.next();
    }
  }

  /**
   * Fill empty places whose photo has arrived. Also run after every change, so a place that comes back through redo or
   * "undo delete" shows its photo. Never adds a place, and is not a step of its own in the undo history.
   */
  fill() {
    const editor = this.editor();
    if (this.closed || !editor || editor.isDestroyed) return;
    const ready = slots(editor.state.doc).filter((s) => !s.item.assetId && this.tasks.get(s.item.slotId)?.status === "done");
    if (!ready.length) return;
    const tr = editor.state.tr.setMeta("addToHistory", false);
    for (const s of ready) {
      const { asset } = this.tasks.get(s.item.slotId)!;
      patchSlot(tr, s.item.slotId, { assetId: asset!.id, hint: "", ...(s.item.alt || !asset!.alt ? {} : { alt: asset!.alt }) });
    }
    editor.view.dispatch(tr);
  }

  open() {
    this.closed = false;
  }
  /** the article is no longer on screen: nothing may arrive late */
  close() {
    this.closed = true;
    this.running.forEach((c) => c.abort());
    this.tasks.forEach((t) => URL.revokeObjectURL(t.preview));
    this.listeners.clear();
  }
}
