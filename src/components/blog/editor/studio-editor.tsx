"use client";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { brandCss } from "@/lib/blog/brand";
import { newSlotId, safeUrl, type DocNode } from "@/lib/blog/doc";
import { articleLocales, statusLabels, type AssetView, type BrandSettings, type Perm } from "@/lib/blog/types";
import type { EditorArticle } from "@/lib/blog/articles";
import type { AI_TASKS } from "@/lib/blog/ai";
import { API, ApiError, call, messageOf, sendPhoto, when } from "../client";
import { blockActions, BlockMenu, Canvas, InsertMenu } from "./canvas";
import { patchSlot, toNodes } from "./commands";
import { Dialog, HistoryDialog, PhotoDialog, PreviewDialog, type PhotoChoice } from "./dialogs";
import { Icon, type IconName } from "./icons";
import { INSERT_ITEMS, photoBlocks, putBlocks } from "./insert-items";
import { CtaNode, FigureNode, GalleryNode } from "./nodes";
import { Outline } from "./outline";
import { pasteExtension } from "./paste-extension";
import { anchorAtSelection, bookmarks, Bookmarks, setBookmarks } from "./plugins";
import { Saver, type Backup, type Fields, type SaveState } from "./saver";
import { baseExtensions } from "./schema";
import { AiPanel, InfoPanel } from "./side-panels";
import { AssetStore, StudioProvider, type StudioCtx } from "./studio-context";
import { Uploads } from "./uploads";

export type StudioProps = {
  article: EditorArticle;
  site: { id: string; name: string; categories: string[]; address: string | null };
  sites: { id: string; name: string }[];
  brand: BrandSettings;
  templates: { id: string; name: string; description: string; contentJson: DocNode }[];
  ai: { ready: boolean; model?: string };
  aiTasks: typeof AI_TASKS;
  canImport: boolean;
};

/** The live editor for code that runs outside React (uploads, paste). */
class Handle {
  editor: Editor | null = null;
  place: (pos: number, files: File[]) => void = () => {};
  set(editor: Editor, place: (pos: number, files: File[]) => void) {
    this.editor = editor;
    this.place = place;
  }
}

type Notice = { text: string; tone: "ok" | "bad"; link?: { href: string; label: string } } | null;
/** What waits for the person to choose a place: "photos" opens the dialog there; blocks are put there directly. */
type Picking = { label: string; then: (pos: number) => void } | null;
type PhotoTarget = { kind: "insert" } | { kind: "slot"; slotId: string; swap: boolean } | { kind: "cover" } | { kind: "share" };

export function StudioEditor({ article, site, sites, brand, templates, ai, aiTasks, canImport }: StudioProps) {
  const [meta, setMeta] = useState(article);
  const perms = useMemo(() => new Set<Perm>(meta.perms), [meta.perms]);
  const editable = perms.has("write") && meta.status !== "archived";

  /* ---------- fields outside the text ---------- */
  const [fields, setFields] = useState<Omit<Fields, "contentJson">>(() => ({ title: article.title, excerpt: article.excerpt, coverAssetId: article.coverAssetId, category: article.category, tags: article.tags, author: article.author, seo: article.seo }));
  const fieldsRef = useRef(fields);
  const [doc, setDoc] = useState<DocNode>(article.contentJson);

  /* ---------- editor ---------- */
  const assets = useState(() => new AssetStore(article.assets))[0];
  const handle = useState(() => new Handle())[0];
  const uploads = useState(() => new Uploads(() => handle.editor, (f, p, s) => sendPhoto(article.siteId, f, p, s), assets.add))[0];
  const saver = useRef<Saver<EditorArticle> | null>(null);
  const [liveSaver, setLiveSaver] = useState<Saver<EditorArticle> | null>(null);
  /** has the person put the cursor somewhere? Until then there is no chosen position. */
  const placed = useRef(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [picking, setPicking] = useState<Picking>(null);
  const [photo, setPhoto] = useState<PhotoTarget | null>(null);

  /** new photo places at an exact position, then their uploads; order is the order given */
  const placePhotos = useCallback(
    (pos: number, files: File[], picked: AssetView[] = [], layout: "single" | 2 | 3 = "single") => {
      const editor = handle.editor;
      if (!editor) return;
      assets.add(...picked);
      const list = [...picked.map((a) => ({ slotId: newSlotId(), assetId: a.id, alt: a.alt, hint: "", file: null })), ...files.map((file) => ({ slotId: newSlotId(), assetId: null, alt: "", hint: `Ảnh chưa tải xong: ${file.name}`.slice(0, 200), file }))];
      putBlocks(
        editor,
        pos,
        photoBlocks(
          list.map(({ slotId, assetId, alt, hint }) => ({ slotId, assetId, alt, hint })),
          layout,
        ),
      );
      // once the dialog or the "+" menu is gone, writing goes on in the article (not on phones: that would open the keyboard over the photo)
      if (matchMedia("(pointer: fine)").matches) setTimeout(() => !editor.isDestroyed && !document.querySelector("dialog[open]") && editor.view.focus(), 0);
      uploads.add(list.flatMap((i) => (i.file ? [{ slotId: i.slotId, file: i.file, created: true }] : [])));
    },
    [assets, uploads, handle],
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    content: article.contentJson,
    extensions: useState(() => [...baseExtensions({ figure: FigureNode, gallery: GalleryNode, cta: CtaNode }), Bookmarks, pasteExtension((pos, files) => handle.place(pos, files), (photos) => uploads.add(photos))])[0],
    editorProps: { attributes: { class: "dbs-content", role: "textbox", "aria-multiline": "true", "aria-label": "Nội dung bài viết", spellcheck: "false" } },
    onCreate: ({ editor: e }) => {
      handle.set(e, placePhotos);
    },
    onFocus: () => {
      placed.current = true;
    },
    onUpdate: ({ editor: e }) => {
      uploads.fill();
      setDoc(e.getJSON() as DocNode);
      saver.current?.touch();
    },
  });

  /* ---------- saving ---------- */
  const [backup, setBackup] = useState<Backup | null>(null);
  useEffect(() => {
    if (!editor) return;
    const s = new Saver<EditorArticle>({
      id: article.id,
      version: article.version,
      read: () => ({ ...fieldsRef.current, contentJson: editor.getJSON() as DocNode }),
      send: (version, mode, changed) => call("PATCH", `articles/${article.id}`, { version, mode, fields: changed }),
      saved: (reply) => setMeta(reply),
      store: typeof window === "undefined" ? null : window.localStorage,
    });
    saver.current = s;
    const left = editable ? s.recover() : null;
    setBackup(left);
    setLiveSaver(s);
    return () => s.close();
  }, [editor, article.id, article.version, editable]);
  useEffect(() => {
    uploads.open();
    return () => uploads.close();
  }, [uploads]);

  const saveState = useSyncExternalStore(liveSaver?.subscribe ?? never, liveSaver?.get ?? saved, saved);
  useSyncExternalStore(uploads.subscribe, uploads.get, uploads.get);
  const uploading = uploads.pending();

  const set = useCallback((patch: Partial<Fields>) => {
    fieldsRef.current = { ...fieldsRef.current, ...patch };
    setFields(fieldsRef.current);
    saver.current?.touch();
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => (saver.current?.dirty || uploads.pending()) && e.preventDefault();
    const again = () => saver.current?.state.kind === "error" && void saver.current.flush();
    window.addEventListener("beforeunload", warn);
    window.addEventListener("online", again);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("online", again);
    };
  }, [uploads]);
  // every link of the admin (its menu too): save first, and stay when that fails
  useEffect(() => {
    const leave = async (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.closest(".dbs-content") || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const waiting = uploads.pending();
      if (!saver.current?.dirty && !waiting) return;
      e.preventDefault();
      e.stopPropagation();
      if (waiting && !confirm(`Còn ${waiting} ảnh chưa tải xong. Rời trang bây giờ thì các ảnh đó phải chọn lại. Vẫn rời?`)) return;
      if ((await saver.current!.flush()) || confirm("Chưa lưu được lên máy chủ. Bản đang viết được giữ tạm trên trình duyệt này. Vẫn rời trang?")) {
        uploads.close();
        window.location.assign(link.href);
      }
    };
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  }, [uploads]);

  /* ---------- photos: remember the place first, then open the dialog ---------- */
  const closePhoto = useCallback(() => {
    setPhoto(null);
    const e = handle.editor;
    if (e && !e.isDestroyed) e.view.dispatch(setBookmarks(e.state.tr, { insert: null, insertLost: false }));
  }, [handle]);
  const photoAt = useCallback((pos: number, clear?: { from: number; to: number }) => {
    const e = handle.editor!;
    setPicking(null);
    if (clear) e.view.dispatch(e.state.tr.delete(clear.from, clear.to));
    const at = clear ? clear.from : pos;
    e.view.dispatch(setBookmarks(e.state.tr, { insert: { from: at, to: at, replace: false }, insertLost: false }));
    setPhoto({ kind: "insert" });
  }, [handle]);
  const askPlace = useCallback((label: string, then: (pos: number) => void) => setPicking({ label, then }), []);
  const addPhoto = () => {
    const e = editor!;
    const blank = e.state.doc.childCount === 1 && !e.state.doc.textContent && e.state.doc.firstChild!.isTextblock;
    if (!placed.current && !blank) return askPlace("Chèn ảnh vào đây", photoAt);
    e.view.dispatch(setBookmarks(e.state.tr, { insert: anchorAtSelection(e.state.selection), insertLost: false }));
    setPhoto({ kind: "insert" });
  };
  const putAt = (then: (pos: number) => void, label: string) => (placed.current ? then(editor!.state.selection.to) : askPlace(label, then));

  const chosePhotos = (c: PhotoChoice) => {
    const e = handle.editor!;
    const target = photo!;
    if (target.kind === "slot") {
      const { slotId, swap } = target;
      if (c.assets[0]) {
        const a = c.assets[0];
        assets.add(a);
        e.commands.command(({ tr }) => patchSlot(tr, slotId, { assetId: a.id, hint: "", ...(swap ? {} : { alt: a.alt }) }));
      } else uploads.add([{ slotId, file: c.files[0], replace: swap }]);
      return closePhoto();
    }
    if (target.kind !== "insert") {
      const key = target.kind;
      const apply = (a: AssetView) => (assets.add(a), set(key === "cover" ? { coverAssetId: a.id } : { seo: { ...fieldsRef.current.seo, shareAssetId: a.id } }));
      if (c.assets[0]) apply(c.assets[0]);
      else void uploadCover(c.files[0], apply);
      return closePhoto();
    }
    const { insert } = bookmarks(e.state);
    closePhoto();
    if (!insert) {
      // the chosen place was deleted meanwhile: never guess, ask again
      setNotice({ tone: "bad", text: "Vị trí đã chọn không còn trong bài. Hãy bấm vào nơi muốn đặt ảnh." });
      return askPlace("Đặt ảnh vào đây", (pos) => (setPicking(null), placePhotos(pos, c.files, c.assets, c.layout)));
    }
    let pos = insert.to;
    if (c.replaceText && insert.from < insert.to) {
      const tr = e.state.tr.delete(insert.from, insert.to);
      pos = tr.mapping.map(insert.from);
      e.view.dispatch(tr);
    }
    placePhotos(pos, c.files, c.assets, c.layout);
  };
  const [cover, setCover] = useState<{ status: string; file: File; apply: (a: AssetView) => void; failed: boolean } | null>(null);
  const uploadCover = async (file: File, apply: (a: AssetView) => void) => {
    setCover({ file, apply, failed: false, status: "Đang tải ảnh đại diện…" });
    try {
      apply(await sendPhoto(article.siteId, file, (p) => setCover({ file, apply, failed: false, status: `Đang tải ảnh đại diện… ${Math.round(p * 100)}%` })));
      setCover(null);
    } catch (e) {
      setCover({ file, apply, failed: true, status: messageOf(e) });
    }
  };

  const ctx = useMemo<StudioCtx>(() => {
    const act = () => blockActions(handle.editor!);
    return {
      assets,
      uploads,
      editable,
      choosePhoto: (slotId, swap) => setPhoto({ kind: "slot", slotId, swap }),
      startDrag: (e, pos) => {
        const ed = handle.editor!;
        e.stopPropagation();
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", "");
        ed.view.dispatch(setBookmarks(ed.state.tr, { drag: pos }));
      },
      move: (pos, step) => act().move(pos, step),
      duplicate: (pos) => act().duplicate(pos),
      remove: (pos) => act().remove(pos),
    };
  }, [assets, uploads, editable, handle]);

  /* ---------- actions ---------- */
  const [dialog, setDialog] = useState<"preview" | "history" | "template" | "publish" | "more" | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  // the right-hand panel is tucked away, never removed: its tab and an AI answer are still there when it comes back
  const [panel, setPanel] = useState<"info" | "ai">("info");
  const [panelOpen, setPanelOpen] = useState(false);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    // the tools start open on a computer, closed on a phone
    const big = window.matchMedia("(min-width: 1180px)");
    const fit = () => (setWide(big.matches), setPanelOpen(big.matches));
    fit();
    big.addEventListener("change", fit);
    return () => big.removeEventListener("change", fit);
  }, []);
  useEffect(() => {
    if (!notice || notice.tone === "bad") return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const act = async (label: string, run: () => Promise<Notice | void>) => {
    if (busy) return;
    setBusy(label);
    setNotice(null);
    try {
      if (uploading && label !== "Lưu nháp" && !confirm(`Còn ${uploading} ảnh chưa tải xong và sẽ không có trong bản này. Vẫn tiếp tục?`)) return;
      if (!(await saver.current!.flush(label === "Lưu nháp" ? "manual" : "auto"))) return setNotice({ tone: "bad", text: "Chưa lưu được nên chưa thực hiện. Xem trạng thái lưu ở trên." });
      const n = await run();
      if (n) setNotice(n);
    } catch (e) {
      if (e instanceof ApiError && e.code === "needs_confirm") return setWarnings(e.extra.warnings as string[]), setDialog("publish");
      setNotice({ tone: "bad", text: messageOf(e) });
    } finally {
      setBusy("");
    }
  };
  const adopt = (a: EditorArticle) => (saver.current!.adopt(a.version), setMeta(a));
  const change = async (what: string, body: object = {}) => adopt(await call<EditorArticle>("POST", `articles/${article.id}/${what}`, { version: saver.current!.version, ...body }));
  const publish = (confirmed: boolean) =>
    act("Xuất bản", async () => {
      await change("publish", { confirm: confirmed });
      setDialog(null);
      return { tone: "ok", text: site.address ? "Đã xuất bản. Website sẽ hiện bản mới." : "Đã xuất bản. Bản này đã có trong API của website." };
    });

  const [languages, setLanguages] = useState(article.languages);
  const missing = Object.entries(articleLocales).filter(([l]) => l !== meta.locale && !languages.some((x) => x.locale === l));
  const translateAll = () =>
    act("Tự dịch", async () => {
      let first = "";
      for (const [locale] of missing) {
        const made = await call<EditorArticle>("POST", `articles/${article.id}/translations`, { locale, auto: true });
        first ||= made.id;
        setLanguages(made.languages);
      }
      openTo(`/admin/blog/edit/${first}`);
    });
  const openTo = (href: string) => window.location.assign(href);
  const conflict = saveState.kind === "conflict" ? saveState : null;
  const address = site.address?.replace("{slug}", fields.slug || meta.slug) ?? null;
  const liveAddress = site.address && meta.publishedSlug ? site.address.replace("{slug}", meta.publishedSlug) : null;
  const css = useMemo(() => brandCss(brand), [brand]);
  const headingFor = meta.live && meta.status !== "published" ? `${statusLabels[meta.status]} · bản cũ vẫn đang đăng` : statusLabels[meta.status];

  if (!editor) return <div className="bs-loading">Đang mở trình soạn thảo…</div>;
  const saveText = { saved: "Đã lưu", dirty: "Có thay đổi…", saving: "Đang lưu", error: "Chưa lưu được", conflict: "Chưa lưu được" }[saveState.kind];

  return (
    <StudioProvider value={ctx}>
      <style>{css}</style>
      <div className={`bs-app ${panelOpen ? "has-panel" : ""}`}>
        <header className="bs-top">
          <Link href="/admin/blog" className="bs-tool" aria-label="Về danh sách bài" title="Về danh sách bài" prefetch={false}>
            <Icon name="back" />
          </Link>
          <div className="bs-status">
            <span className="bs-site">{site.name}</span>
            <span className={`bs-chip is-${meta.status}`} data-testid="status">
              {headingFor}
            </span>
            <span className={`bs-save is-${saveState.kind}`} role="status" aria-live="polite" data-testid="save-state" title={saveState.kind === "error" ? saveState.message : `Lưu lần cuối: ${when(meta.updatedAt)}`}>
              {saveText}
            </span>
            {saveState.kind === "error" && (
              <button type="button" className="bs-link" onClick={() => void saver.current!.flush()}>
                Thử lại
              </button>
            )}
            {uploading > 0 && <span className="bs-save">Đang tải {uploading} ảnh</span>}
          </div>
          <div className="bs-actions">
            {editable && (
              <button type="button" className="bs-btn bs-quiet" disabled={!!busy} onClick={() => void act("Lưu nháp", async () => ({ tone: "ok", text: "Đã lưu và giữ một phiên bản trong lịch sử." }))}>
                Lưu nháp
              </button>
            )}
            <button type="button" className="bs-btn bs-quiet" disabled={!!busy} onClick={() => (editable ? void act("Xem trước", async () => setDialog("preview")) : setDialog("preview"))}>
              Xem trước
            </button>
            {editable && meta.status === "draft" && !perms.has("publish") && (
              <button type="button" className="bs-btn" disabled={!!busy} onClick={() => void act("Gửi duyệt", async () => (await change("submit"), { tone: "ok", text: "Đã gửi duyệt. Người duyệt sẽ xuất bản bài." }))}>
                Gửi duyệt
              </button>
            )}
            {editable && perms.has("publish") && (
              <button type="button" className="bs-btn" disabled={!!busy || (meta.status === "published" && saveState.kind === "saved")} onClick={() => void publish(false)}>
                {busy === "Xuất bản" ? "Đang xuất bản…" : meta.status === "published" ? "Đã xuất bản" : meta.live ? "Cập nhật bài đăng" : "Xuất bản"}
              </button>
            )}
            <button type="button" className="bs-tool" aria-label="Thao tác khác" title="Thao tác khác" onClick={() => setDialog("more")}>
              <Icon name="more" />
            </button>
            <button type="button" className="bs-btn bs-quiet bs-tools-toggle" aria-expanded={panelOpen} onClick={() => setPanelOpen(true)}>
              AI & SEO
            </button>
          </div>
        </header>

        {editable && <Toolbar editor={editor} onPhoto={addPhoto} onItem={(blocks) => putAt((pos) => (setPicking(null), putBlocks(editor, pos, blocks)), "Thêm vào đây")} onTemplate={() => setDialog("template")} />}

        <main className="bs-main">
          {(notice || picking || backup || cover || (saveState.kind === "error" && saveState.message)) && (
            <div className="bs-notices">
              {picking && (
                <p className="bs-warnbox" role="status">
                  Chọn một vị trí trong bài (nút “{picking.label}”).{" "}
                  <button type="button" className="bs-link" onClick={() => setPicking(null)}>
                    Hủy
                  </button>
                </p>
              )}
              {saveState.kind === "error" && (
                <p className="bs-error" role="alert">
                  Chưa lưu được: {saveState.message} Bản đang viết được giữ tạm trên trình duyệt này.
                </p>
              )}
              {notice && (
                <p className={notice.tone === "ok" ? "bs-okbox" : "bs-error"} role={notice.tone === "ok" ? "status" : "alert"}>
                  {notice.text}{" "}
                  <button type="button" className="bs-link" onClick={() => setNotice(null)}>
                    Đóng
                  </button>
                </p>
              )}
              {cover && (
                <p className={cover.failed ? "bs-error" : "bs-warnbox"} role="status">
                  {cover.status}{" "}
                  {cover.failed && (
                    <>
                      <button type="button" className="bs-link" onClick={() => void uploadCover(cover.file, cover.apply)}>
                        Thử lại
                      </button>{" "}
                      <button type="button" className="bs-link" onClick={() => setCover(null)}>
                        Hủy
                      </button>
                    </>
                  )}
                </p>
              )}
              {backup && (
                <p className="bs-warnbox" role="status">
                  Trình duyệt này còn một bản chưa kịp lưu lúc {when(backup.at)}
                  {backup.version !== article.version ? " (máy chủ đã có bản mới hơn)" : ""}.{" "}
                  <button
                    type="button"
                    className="bs-link"
                    onClick={() => {
                      const { contentJson, ...rest } = backup.fields;
                      fieldsRef.current = { ...fieldsRef.current, ...rest };
                      setFields(fieldsRef.current);
                      editor.commands.setContent(contentJson);
                      saver.current!.touch();
                      setBackup(null);
                    }}
                  >
                    Khôi phục
                  </button>{" "}
                  <button type="button" className="bs-link" onClick={() => (saver.current!.forget(), setBackup(null))}>
                    Bỏ qua
                  </button>
                </p>
              )}
            </div>
          )}
          {!editable && <p className="bs-warnbox">{meta.status === "archived" ? "Bài đang ở kho lưu trữ. Khôi phục ở menu ⋯ để sửa." : "Bạn chỉ có quyền xem bài này."}</p>}
          <nav className="bs-langs" aria-label="Ngôn ngữ của bài">
            {Object.entries(articleLocales).map(([l, name]) => {
              const there = languages.find((x) => x.locale === l);
              const [status, live] = l === meta.locale ? [meta.status, meta.live] : [there?.status, there?.live];
              const label = (
                <>
                  {name} <small className={live ? "is-live" : ""}>{status ? (live ? "Đang đăng" : statusLabels[status]) : "+ Dịch tay"}</small>
                </>
              );
              if (l === meta.locale) return <span key={l} aria-current="true">{label}</span>;
              if (there) return <a key={l} href={`/admin/blog/edit/${there.id}`}>{label}</a>;
              if (!perms.has("write")) return null;
              return (
                <button key={l} type="button" disabled={!!busy} onClick={() => void act("Thêm bản dịch", async () => openTo(`/admin/blog/edit/${(await call<EditorArticle>("POST", `articles/${article.id}/translations`, { locale: l })).id}`))}>
                  {label}
                </button>
              );
            })}
            {!!missing.length && perms.has("write") && perms.has("ai") && (
              <button type="button" className="bs-langs-auto" disabled={!!busy} onClick={() => void translateAll()}>
                <Icon name="ai" size={17} /> {busy === "Tự dịch" ? "Đang dịch, có thể mất vài phút…" : `Tự dịch sang ${missing.map(([, name]) => name).join(" + ")}`}
              </button>
            )}
          </nav>
          {meta.translationOf && !meta.everPublished && <p className="bs-note bs-langs-note">Bản này được tạo từ bài gốc, ảnh đã nằm đúng chỗ. Đọc lại phần chữ {articleLocales[meta.locale as keyof typeof articleLocales]}, sửa chỗ chưa đúng rồi bấm Xuất bản.</p>}
          <div className="bs-page dbs-article">
            <label className="bs-title">
              <span>Tiêu đề bài viết</span>
              <Grow
                value={fields.title}
                placeholder="Nhập tiêu đề bài viết"
                aria-label="Tiêu đề bài viết"
                maxLength={200}
                disabled={!editable}
                onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })}
                onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && e.preventDefault()}
              />
            </label>
            <label className="bs-excerpt">
              <span>Mô tả ngắn (không bắt buộc)</span>
              <Grow value={fields.excerpt} placeholder="Một, hai câu giới thiệu bài — hiện ở danh sách bài" aria-label="Mô tả ngắn" maxLength={500} disabled={!editable} onChange={(e) => set({ excerpt: e.target.value })} />
            </label>
            <p className="bs-body-label" id="bs-body">
              Nội dung bài viết
            </p>
            <Canvas editor={editor} editable={editable} picking={picking?.label ?? null} onGap={(pos) => picking?.then(pos)} onPhotoAt={photoAt} onDropFiles={(files, pos) => placePhotos(pos, files)}>
              <EditorContent editor={editor} className="bs-editor" />
              {editable && !doc.content?.some((n) => n.type !== "paragraph" || n.content) && <p className="bs-hint">Viết ở đây. Gõ “/” hoặc bấm “+” để thêm ảnh, tiêu đề, bảng… Hoặc bấm “Mẫu” ở thanh trên.</p>}
            </Canvas>
          </div>
        </main>

        {panelOpen ? (
          <button type="button" className="bs-tuck" aria-label="Ẩn bảng vào mép màn hình" title="Ẩn vào mép" aria-expanded aria-controls="bs-side" onClick={() => setPanelOpen(false)}>
            <Icon name="next" size={18} />
          </button>
        ) : (
          <div className="bs-edge" role="group" aria-label="Mở bảng bên phải">
            <Icon name="back" size={16} />
            {(["ai", "info"] as const).map((k) => (
              <button key={k} type="button" aria-expanded={false} aria-controls="bs-side" onClick={() => (setPanel(k), setPanelOpen(true))}>
                <i>
                  <Icon name={k === "ai" ? "ai" : "page"} size={19} />
                </i>
                {k === "ai" ? "Trợ lý AI" : "Bài & SEO"}
              </button>
            ))}
          </div>
        )}
        <aside id="bs-side" className="bs-side" aria-label="Công cụ" hidden={!panelOpen}>
          <div className="bs-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={panel === "info"} onClick={() => setPanel("info")}>
              Bài & SEO
            </button>
            <button type="button" role="tab" aria-selected={panel === "ai"} onClick={() => setPanel("ai")}>
              Trợ lý AI
            </button>
            <button type="button" className="bs-tool bs-side-close" aria-label="Thu gọn bảng công cụ" onClick={() => setPanelOpen(false)}>
              <Icon name="next" size={20} />
            </button>
          </div>
          <div className="bs-side-body">
            {panel === "info" && <InfoPanel fields={{ ...fields, contentJson: doc }} set={set} slug={meta.slug} address={address} everPublished={meta.everPublished} categories={site.categories} assets={assets.get()} doc={doc} onCover={(kind) => setPhoto({ kind })} onSlugReset={() => set({ slug: "" })} editable={editable} defaultAuthor={site.name} />}
            {/* kept mounted, so an answer under way survives looking at the other tab */}
            <div hidden={panel !== "ai"}>
              <AiPanel
                editor={editor}
                siteId={article.siteId}
                tasks={aiTasks}
                status={ai}
                title={fields.title}
                assets={assets.get()}
                canUse={editable && perms.has("ai")}
                onTitle={(title) => set({ title })}
                onSeo={(title, description) => set({ seo: { ...fieldsRef.current.seo, title, description } })}
                onInsert={(blocks) => {
                  if (!wide) setPanelOpen(false);
                  askPlace("Chèn vào đây", (pos) => (setPicking(null), putBlocks(editor, pos, blocks)));
                }}
                onBeforeReplace={() => saver.current!.flush("manual")}
              />
            </div>
          </div>
        </aside>
      </div>

      {photo && (
        <PhotoDialog
          siteId={article.siteId}
          multiple={photo.kind === "insert"}
          canImport={canImport}
          selectedText={photo.kind === "insert" ? selectedText(editor) : ""}
          where={photo.kind === "insert" ? placeText(editor) : photo.kind === "slot" ? "Ảnh sẽ nằm đúng vị trí đã chọn, giữ nguyên chú thích và kích thước." : photo.kind === "cover" ? "Ảnh đại diện không chèn vào nội dung bài." : "Ảnh hiện khi chia sẻ đường dẫn bài viết."}
          onChoose={chosePhotos}
          onClose={closePhoto}
        />
      )}
      {dialog === "preview" && (
        <PreviewDialog
          id={article.id}
          onClose={() => setDialog(null)}
          footer={
            <a className="bs-btn bs-quiet" href={`${API}/articles/${article.id}/preview`} target="_blank" rel="noreferrer">
              Mở ở tab mới
            </a>
          }
        />
      )}
      {dialog === "history" && (
        <HistoryDialog
          id={article.id}
          canRestore={editable}
          onClose={() => setDialog(null)}
          onRestore={async (rid) => {
            if (!(await saver.current!.flush("manual"))) throw new ApiError("save", "Chưa lưu được bản hiện tại nên chưa khôi phục.");
            await call("POST", `articles/${article.id}/revisions/${rid}/restore`, { version: saver.current!.version });
            window.location.reload();
          }}
        />
      )}
      {dialog === "template" && (
        <TemplateDialog
          templates={templates}
          onClose={() => setDialog(null)}
          onApply={async (blocks, how) => {
            if (how === "all" && !(await saver.current!.flush("manual"))) return setNotice({ tone: "bad", text: "Chưa lưu được bản hiện tại nên chưa áp dụng mẫu." });
            const { tr, doc: now, schema } = editor.state;
            const nodes = toNodes(schema, blocks);
            const blank = !now.textContent && now.childCount === 1 && now.firstChild!.isTextblock;
            if (how === "all" || blank) tr.replaceWith(0, now.content.size, nodes);
            else tr.insert(how === "start" ? 0 : now.content.size, nodes);
            editor.view.dispatch(tr);
            setDialog(null);
            setNotice({ tone: "ok", text: "Đã áp dụng mẫu. Bấm Hoàn tác nếu muốn quay lại." });
          }}
          blank={!doc.content?.some((n) => n.type !== "paragraph" || n.content)}
        />
      )}
      {dialog === "publish" && (
        <Dialog
          title="Kiểm tra trước khi xuất bản"
          onClose={() => setDialog(null)}
          footer={
            <>
              <button type="button" className="bs-btn bs-quiet" onClick={() => setDialog(null)}>
                Quay lại sửa
              </button>
              <button type="button" className="bs-btn" disabled={!!busy} onClick={() => void publish(true)}>
                Vẫn xuất bản
              </button>
            </>
          }
        >
          <ul className="bs-tips">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Dialog>
      )}
      {dialog === "more" && (
        <MoreDialog
          meta={meta}
          perms={perms}
          sites={sites}
          liveAddress={liveAddress}
          onClose={() => setDialog(null)}
          onHistory={() => setDialog("history")}
          run={(what, siteId) => {
            setDialog(null);
            void act(what, async () => {
              if (what === "Sao chép") return openTo(`/admin/blog/edit/${(await call<{ id: string }>("POST", `articles/${article.id}/copy`, { siteId })).id}`);
              if (what === "Lưu thành mẫu") {
                const name = prompt("Đặt tên cho mẫu:", fields.title);
                if (!name) return;
                await call("POST", `sites/${article.siteId}/templates`, { name, contentJson: editor.getJSON() });
                return { tone: "ok", text: "Đã lưu thành mẫu của website." };
              }
              if (what === "Rút lại") return await change("return"), { tone: "ok", text: "Bài trở lại bản nháp." };
              if (what === "Gỡ bài") return await change("unpublish"), { tone: "ok", text: "Đã gỡ bài khỏi website. Bản nháp vẫn còn." };
              if (what === "Lưu trữ") return await change("archive"), openTo("/admin/blog");
              if (what === "Khôi phục") return await change("unarchive"), window.location.reload();
              if (what === "Xóa hẳn" && confirm("Xóa hẳn bài này cùng lịch sử? Không thể khôi phục.")) {
                await call("DELETE", `articles/${article.id}`);
                saver.current!.forget();
                openTo("/admin/blog");
              }
            });
          }}
        />
      )}
      {conflict && (
        <Dialog title="Bài đã được sửa ở nơi khác" onClose={() => {}}>
          <p>
            {conflict.by ?? "Một cửa sổ khác"} đã lưu bài này{conflict.at ? ` lúc ${when(conflict.at)}` : ""}. Bản bạn đang viết chưa bị mất và chưa ghi đè lên bản kia. Bạn muốn làm gì?
          </p>
          <div className="bs-choices">
            <button type="button" className="bs-btn" onClick={() => void saver.current!.flush("overwrite")}>
              Giữ bản của tôi
              <small>Bản kia được cất trong Lịch sử</small>
            </button>
            <button
              type="button"
              className="bs-btn bs-quiet"
              onClick={async () => {
                try {
                  const rest = { ...fieldsRef.current };
                  delete rest.slug;
                  const { id } = await call<{ id: string }>("POST", `sites/${article.siteId}/articles`, { ...rest, title: `${rest.title} (bản của tôi)`, contentJson: editor.getJSON() });
                  saver.current!.close();
                  saver.current!.forget();
                  openTo(`/admin/blog/edit/${id}`);
                } catch (e) {
                  setNotice({ tone: "bad", text: messageOf(e) });
                }
              }}
            >
              Lưu bản của tôi thành bài mới
              <small>Giữ cả hai</small>
            </button>
            <button
              type="button"
              className="bs-btn bs-quiet"
              onClick={() => {
                if (!confirm("Bỏ những gì bạn vừa viết ở cửa sổ này và tải bản mới?")) return;
                saver.current!.close();
                saver.current!.forget();
                window.location.reload();
              }}
            >
              Tải bản mới
              <small>Bỏ phần vừa viết ở cửa sổ này</small>
            </button>
          </div>
        </Dialog>
      )}
    </StudioProvider>
  );
}
const SAVED = { kind: "saved" } as const;
const saved = (): SaveState => SAVED;
const never = () => () => {};

/** A text field as tall as its text, in every browser. */
function Grow(props: React.ComponentProps<"textarea">) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      el.style.height = "0";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [props.value]);
  return <textarea ref={ref} rows={1} {...props} />;
}

const selectedText = (editor: Editor) => {
  const { insert } = bookmarks(editor.state);
  return insert && insert.from < insert.to ? editor.state.doc.textBetween(insert.from, insert.to, " ").trim() : "";
};
/** Says in words where the photo will go. */
function placeText(editor: Editor) {
  const { insert } = bookmarks(editor.state);
  if (!insert) return "Vị trí chèn không còn: sau khi chọn ảnh, bạn sẽ chọn lại vị trí.";
  const { doc } = editor.state;
  const clip = (v: string, end?: boolean) => (v.length > 40 ? (end ? `…${v.slice(-40)}` : `${v.slice(0, 40)}…`) : v);
  const before = doc.textBetween(Math.max(0, insert.to - 200), insert.to, "\n").trim().split("\n").at(-1) ?? "";
  const after = doc.textBetween(insert.to, Math.min(doc.content.size, insert.to + 200), "\n").trim().split("\n")[0] ?? "";
  return before ? `Ảnh sẽ nằm ngay sau: “${clip(before, true)}”` : after ? `Ảnh sẽ nằm ngay trước: “${clip(after)}”` : "Ảnh sẽ nằm ở vị trí con trỏ.";
}

/* ---------- toolbar ---------- */
function Toolbar({ editor, onPhoto, onItem, onTemplate }: { editor: Editor; onPhoto: () => void; onItem: (blocks: DocNode[]) => void; onTemplate: () => void }) {
  const [open, setOpen] = useState<"heading" | "add" | "link" | "block" | null>(null);
  const [left, setLeft] = useState(0);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      undo: e.can().undo(),
      redo: e.can().redo(),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h: e.isActive("heading"),
      ul: e.isActive("bulletList"),
      ol: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      table: e.isActive("table"),
    }),
  });
  const show = (k: NonNullable<typeof open>, e: React.MouseEvent) => {
    const b = e.currentTarget.closest(".bs-toolbar")!.getBoundingClientRect();
    setLeft(Math.max(8, Math.min(e.currentTarget.getBoundingClientRect().left - b.left, b.width - 300)));
    setOpen(open === k ? null : k);
  };
  const tool = (icon: IconName, label: string, run: (e: React.MouseEvent) => void, o: { on?: boolean; off?: boolean; cls?: string; menu?: boolean } = {}) => (
    <button type="button" className={`bs-tb ${o.cls ?? ""}`} aria-label={label} title={label} aria-pressed={o.menu ? undefined : o.on} aria-haspopup={o.menu ? "menu" : undefined} disabled={o.off} onMouseDown={(e) => e.preventDefault()} onClick={run}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
  const chain = () => editor.chain().focus();
  const current = open === "block" ? blockActions(editor).current() : null;
  const close = useCallback(() => setOpen(null), []);
  return (
    <div className="bs-toolbar">
      <div className="bs-scroll" role="toolbar" aria-label="Định dạng nội dung">
        {tool("undo", "Hoàn tác", () => chain().undo().run(), { off: !s.undo })}
        {tool("redo", "Làm lại", () => chain().redo().run(), { off: !s.redo })}
        <i />
        {tool("photo", "Ảnh", onPhoto, { cls: "is-main" })}
        {tool("plus", "Thêm", (e) => show("add", e), { menu: true })}
        {tool("heading", "Tiêu đề phụ", (e) => show("heading", e), { on: s.h, menu: true })}
        <i />
        {tool("bold", "Đậm", () => chain().toggleBold().run(), { on: s.bold })}
        {tool("italic", "Nghiêng", () => chain().toggleItalic().run(), { on: s.italic })}
        {tool("underline", "Gạch chân", () => chain().toggleUnderline().run(), { on: s.underline })}
        {tool("link", "Liên kết", (e) => show("link", e), { on: s.link, menu: true })}
        <i />
        {tool("list", "Danh sách", () => chain().toggleBulletList().run(), { on: s.ul })}
        {tool("numbers", "Đánh số", () => chain().toggleOrderedList().run(), { on: s.ol })}
        {tool("quote", "Trích dẫn", () => chain().toggleBlockquote().run(), { on: s.quote })}
        {tool("table", "Bảng", () => onItem(INSERT_ITEMS.find((i) => i.key === "table")!.blocks!()))}
        {tool("button", "Nút liên hệ", () => onItem(INSERT_ITEMS.find((i) => i.key === "cta")!.blocks!()))}
        <i />
        {tool("grip", "Khối này", (e) => show("block", e), { menu: true })}
        {tool("gallery", "Mẫu", onTemplate)}
      </div>
      {s.table && (
        <div className="bs-scroll bs-tablebar" role="toolbar" aria-label="Chỉnh bảng">
          {(
            [
              ["+ Hàng", () => chain().addRowAfter().run()],
              ["+ Cột", () => chain().addColumnAfter().run()],
              ["Xóa hàng", () => chain().deleteRow().run()],
              ["Xóa cột", () => chain().deleteColumn().run()],
              ["Gộp / tách ô", () => chain().mergeOrSplit().run()],
              ["Hàng tiêu đề", () => chain().toggleHeaderRow().run()],
              ["Xóa bảng", () => chain().deleteTable().run()],
            ] as const
          ).map(([label, run]) => (
            <button key={label} type="button" className="bs-tb" onMouseDown={(e) => e.preventDefault()} onClick={run}>
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
      {open === "add" && (
        <InsertMenu
          items={INSERT_ITEMS}
          style={{ left, top: "100%" }}
          onClose={close}
          onPick={(i) => {
            close();
            if (i.photo) onPhoto();
            else onItem(i.blocks!());
          }}
        />
      )}
      {open === "heading" && (
        <InsertMenu
          label="Tiêu đề phụ"
          items={[
            { key: "2", label: "Tiêu đề phụ lớn", hint: "Mở một mục mới (H2)", icon: "heading", words: "" },
            { key: "3", label: "Tiêu đề phụ nhỏ", hint: "Mục con (H3)", icon: "heading", words: "" },
            { key: "p", label: "Đoạn văn thường", hint: "Bỏ tiêu đề", icon: "text", words: "" },
          ]}
          style={{ left, top: "100%" }}
          onClose={close}
          onPick={(i) => {
            close();
            if (i.key === "p") chain().setParagraph().run();
            else chain().setHeading({ level: Number(i.key) as 2 | 3 }).run();
          }}
        />
      )}
      {open === "link" && <LinkForm editor={editor} left={left} onClose={close} />}
      {open === "block" && current !== null && (
        <BlockMenu
          editor={editor}
          pos={current}
          style={{ left, top: "100%" }}
          onClose={close}
          onAdd={(pos) => {
            editor.commands.focus();
            putBlocks(editor, pos, [{ type: "paragraph" }]);
          }}
        />
      )}
    </div>
  );
}

function LinkForm({ editor, left, onClose }: { editor: Editor; left: number; onClose: () => void }) {
  const [url, setUrl] = useState<string>(() => editor.getAttributes("link").href ?? "");
  const [label, setLabel] = useState("");
  const [bad, setBad] = useState(false);
  const { empty } = editor.state.selection;
  const existing = editor.isActive("link");
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    box.current?.querySelector("input")?.focus();
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose();
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [onClose]);
  return (
    <form
      ref={box}
      className="bs-menu bs-linkform"
      style={{ left, top: "100%" }}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      onSubmit={(e) => {
        e.preventDefault();
        const raw = url.trim();
        const href = safeUrl(raw) ?? (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(raw) ? safeUrl(`https://${raw}`) : null);
        if (!href) return setBad(true);
        const chain = editor.chain().focus();
        if (empty && !existing) chain.insertContent({ type: "text", text: label.trim() || raw, marks: [{ type: "link", attrs: { href } }] }).run();
        else chain.extendMarkRange("link").setLink({ href }).run();
        onClose();
      }}
    >
      <label>
        Đường dẫn
        <input className="bs-input" value={url} placeholder="https://…" onChange={(e) => (setUrl(e.target.value), setBad(false))} />
      </label>
      {empty && !existing && (
        <label>
          Chữ hiển thị
          <input className="bs-input" value={label} onChange={(e) => setLabel(e.target.value)} />
        </label>
      )}
      {bad && (
        <p className="bs-error" role="alert">
          Đường dẫn chưa đúng. Dùng https://…, mailto:… hoặc tel:…
        </p>
      )}
      <div className="bs-row">
        <button type="submit" className="bs-btn">
          Gắn liên kết
        </button>
        {existing && (
          <button type="button" className="bs-btn bs-quiet" onClick={() => (editor.chain().focus().extendMarkRange("link").unsetLink().run(), onClose())}>
            Bỏ liên kết
          </button>
        )}
      </div>
    </form>
  );
}

/* ---------- templates and other actions ---------- */
function TemplateDialog({ templates, onApply, onClose, blank }: { templates: StudioProps["templates"]; onApply: (blocks: DocNode[], how: "all" | "start" | "end") => Promise<void>; onClose: () => void; blank: boolean }) {
  const [chosen, setChosen] = useState(templates[0]);
  return (
    <Dialog
      title="Áp dụng mẫu bài"
      wide
      onClose={onClose}
      footer={
        chosen &&
        (blank ? (
          <button type="button" className="bs-btn" onClick={() => void onApply(fresh(chosen.contentJson), "all")}>
            Dùng mẫu này
          </button>
        ) : (
          <>
            <button type="button" className="bs-btn bs-quiet" onClick={() => void onApply(fresh(chosen.contentJson), "all")}>
              Thay toàn bộ nội dung
            </button>
            <button type="button" className="bs-btn bs-quiet" onClick={() => void onApply(fresh(chosen.contentJson), "start")}>
              Thêm vào đầu bài
            </button>
            <button type="button" className="bs-btn" onClick={() => void onApply(fresh(chosen.contentJson), "end")}>
              Thêm vào cuối bài
            </button>
          </>
        ))
      }
    >
      {!blank && <p className="bs-note">Nội dung đang có được giữ khi thêm vào đầu hoặc cuối bài. Nếu thay toàn bộ, bản hiện tại được cất vào Lịch sử trước.</p>}
      <div className="bs-history">
        <ul>
          {templates.map((t) => (
            <li key={t.id}>
              <button type="button" aria-pressed={chosen?.id === t.id} onClick={() => setChosen(t)}>
                <b>{t.name}</b>
                <small>{t.description}</small>
              </button>
            </li>
          ))}
        </ul>
        {chosen && <Outline doc={chosen.contentJson} />}
      </div>
    </Dialog>
  );
}
/** new place ids for every use of a template */
const fresh = (doc: DocNode): DocNode[] =>
  (doc.content ?? []).map((n): DocNode => ({
    ...n,
    ...(n.type === "figure" ? { attrs: { ...n.attrs, slotId: newSlotId() } } : n.type === "gallery" ? { attrs: { ...n.attrs, items: (n.attrs!.items as object[]).map((i) => ({ ...i, slotId: newSlotId() })) } } : {}),
    ...(n.content ? { content: fresh({ type: "doc", content: n.content }) } : {}),
  }));

function MoreDialog({ meta, perms, sites, liveAddress, onClose, onHistory, run }: { meta: EditorArticle; perms: Set<Perm>; sites: { id: string; name: string }[]; liveAddress: string | null; onClose: () => void; onHistory: () => void; run: (what: string, siteId?: string) => void }) {
  const [to, setTo] = useState(meta.siteId);
  return (
    <Dialog title="Thao tác khác" onClose={onClose}>
      <div className="bs-choices">
        <button type="button" className="bs-btn bs-quiet" onClick={onHistory}>
          Lịch sử phiên bản
        </button>
        {liveAddress && (
          <a className="bs-btn bs-quiet" href={liveAddress} target="_blank" rel="noreferrer">
            Xem bài trên website
          </a>
        )}
        <a className="bs-btn bs-quiet" href={`${API}/articles/${meta.id}/export`}>
          Tải HTML (ảnh dùng đường dẫn)
        </a>
        <a className="bs-btn bs-quiet" href={`${API}/articles/${meta.id}/export?embed=1`}>
          Tải HTML (ảnh nằm trong tệp)
        </a>
        {perms.has("write") && (
          <button type="button" className="bs-btn bs-quiet" onClick={() => run("Lưu thành mẫu")}>
            Lưu thành mẫu
          </button>
        )}
        {sites.length > 0 && (
          <div className="bs-row">
            <select aria-label="Sao chép sang website" value={to} onChange={(e) => setTo(e.target.value)}>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button type="button" className="bs-btn bs-quiet" onClick={() => run("Sao chép", to)}>
              Sao chép bài sang đây
            </button>
          </div>
        )}
        {perms.has("write") && meta.status === "pending" && (
          <button type="button" className="bs-btn bs-quiet" onClick={() => run("Rút lại")}>
            Trả về bản nháp
          </button>
        )}
        {perms.has("publish") && meta.live && (
          <button type="button" className="bs-btn bs-quiet" onClick={() => run("Gỡ bài")}>
            Gỡ bài khỏi website
          </button>
        )}
        {meta.status !== "archived" && perms.has(meta.live ? "publish" : "write") && (
          <button type="button" className="bs-btn bs-quiet" onClick={() => run("Lưu trữ")}>
            {meta.live ? "Gỡ bài và chuyển vào lưu trữ" : "Chuyển vào lưu trữ"}
          </button>
        )}
        {meta.status === "archived" && (
          <>
            <button type="button" className="bs-btn" onClick={() => run("Khôi phục")}>
              Khôi phục bài
            </button>
            {perms.has("publish") && (
              <button type="button" className="bs-btn bs-danger" onClick={() => run("Xóa hẳn")}>
                Xóa hẳn
              </button>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
