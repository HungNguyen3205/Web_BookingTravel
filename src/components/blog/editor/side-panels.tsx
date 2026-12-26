"use client";
import type { Editor } from "@tiptap/core";
import { Slice } from "@tiptap/pm/model";
import { useEffect, useMemo, useRef, useState } from "react";
import { cleanDoc, countSlots, figure, reviewDoc, safeUrl, type DocNode } from "@/lib/blog/doc";
import { renderBody } from "@/lib/blog/render";
import type { AiResult, AiTask } from "@/lib/blog/ai";
import type { AssetView } from "@/lib/blog/types";
import { call, messageOf, photoUrl } from "../client";
import { toNodes } from "./commands";
import { Icon } from "./icons";
import { aiFresh, bookmarks, rangeText, setBookmarks } from "./plugins";
import type { Fields } from "./saver";

/* ---------- Bài viết & SEO ---------- */
export function InfoPanel({ fields, set, slug, address, everPublished, categories, assets, doc, onCover, onSlugReset, editable, defaultAuthor }: { fields: Fields; set: (p: Partial<Fields>) => void; slug: string; address: string | null; everPublished: boolean; categories: string[]; assets: ReadonlyMap<string, AssetView>; doc: DocNode; onCover: (what: "cover" | "share") => void; onSlugReset: () => void; editable: boolean; defaultAuthor: string }) {
  const seo = fields.seo;
  const title = seo.title || fields.title || "Tiêu đề bài viết";
  const description = seo.description || fields.excerpt;
  const [tag, setTag] = useState("");
  const check = useMemo(() => reviewDoc(doc), [doc]);
  const addTag = () => {
    const t = tag.replace(/,/g, "").trim();
    if (t && !fields.tags.includes(t)) set({ tags: [...fields.tags, t].slice(0, 20) });
    setTag("");
  };
  const tips = [
    title.length > 65 && `Tiêu đề SEO dài ${title.length} ký tự, Google có thể cắt bớt (nên dưới 60–65).`,
    !description && "Chưa có mô tả SEO — Google sẽ tự lấy một đoạn trong bài.",
    description.length > 170 && `Mô tả dài ${description.length} ký tự (nên 120–160).`,
    !fields.coverAssetId && "Chưa có ảnh đại diện.",
    check.missingAlt > 0 && `${check.missingAlt} ảnh chưa có mô tả (alt).`,
    check.emptySlots > 0 && `${check.emptySlots} vị trí ảnh còn trống.`,
    check.unverified > 0 && `${check.unverified} chỗ còn ghi “[cần xác minh: …]”.`,
    check.words > 250 && !doc.content?.some((n) => n.type === "heading") && "Bài dài nhưng chưa có tiêu đề phụ.",
  ].filter(Boolean) as string[];
  const photo = (id: string | null | undefined, what: "cover" | "share", clear: () => void, label: string) => (
    <div className="bs-cover">
      {id && assets.has(id) ? (
        // eslint-disable-next-line @next/next/no-img-element -- chosen photo
        <img src={photoUrl(id, "sm")} alt={assets.get(id)!.alt || label} />
      ) : null}
      <div className="bs-row">
        <button type="button" className="bs-btn bs-quiet" disabled={!editable} onClick={() => onCover(what)}>
          {id ? "Đổi ảnh" : label}
        </button>
        {id && (
          <button type="button" className="bs-btn bs-quiet" disabled={!editable} onClick={clear}>
            Bỏ ảnh
          </button>
        )}
      </div>
    </div>
  );
  return (
    <fieldset disabled={!editable} className="bs-fields">
      <section>
        <h3>Ảnh đại diện</h3>
        <p className="bs-note">Hiện ở danh sách bài và khi chia sẻ. Không tự chèn vào nội dung.</p>
        {photo(fields.coverAssetId, "cover", () => set({ coverAssetId: null }), "Chọn ảnh đại diện")}
      </section>
      <section>
        <h3>Phân loại</h3>
        <label>
          Danh mục
          <input className="bs-input" list="bs-categories" value={fields.category} onChange={(e) => set({ category: e.target.value })} />
          <datalist id="bs-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label>
          Thẻ
          <input className="bs-input" value={tag} placeholder="Gõ rồi bấm Enter" onChange={(e) => setTag(e.target.value)} onBlur={addTag} onKeyDown={(e) => (e.key === "Enter" || e.key === ",") && !e.nativeEvent.isComposing && (e.preventDefault(), addTag())} />
        </label>
        {fields.tags.length > 0 && (
          <div className="bs-chips">
            {fields.tags.map((t) => (
              <button key={t} type="button" aria-label={`Bỏ thẻ ${t}`} onClick={() => set({ tags: fields.tags.filter((x) => x !== t) })}>
                {t} ×
              </button>
            ))}
          </div>
        )}
        <label>
          Tác giả
          <input className="bs-input" value={fields.author} placeholder={defaultAuthor} maxLength={100} onChange={(e) => set({ author: e.target.value })} />
        </label>
      </section>
      <section>
        <h3>Hiển thị trên Google</h3>
        <div className="bs-google" aria-label="Xem thử kết quả tìm kiếm">
          <small>{address ?? `…/${slug}`}</small>
          <b>{title}</b>
          <span>{description || "Mô tả sẽ hiện ở đây."}</span>
        </div>
        <label>
          Tiêu đề SEO <small>{(seo.title ?? "").length}/60</small>
          <input className="bs-input" value={seo.title ?? ""} placeholder="Để trống = dùng tiêu đề bài" maxLength={200} onChange={(e) => set({ seo: { ...seo, title: e.target.value } })} />
        </label>
        <label>
          Mô tả SEO <small>{(seo.description ?? "").length}/160</small>
          <textarea className="bs-input" rows={3} value={seo.description ?? ""} placeholder="Để trống = dùng mô tả ngắn" maxLength={400} onChange={(e) => set({ seo: { ...seo, description: e.target.value } })} />
        </label>
        <label>
          Đường dẫn bài
          <input className="bs-input" value={fields.slug ?? slug} spellCheck={false} onChange={(e) => set({ slug: e.target.value })} />
        </label>
        {everPublished ? (
          <p className="bs-note">Bài đã từng đăng: nếu đổi đường dẫn, địa chỉ cũ sẽ tự chuyển sang địa chỉ mới.</p>
        ) : (
          <button type="button" className="bs-link" onClick={onSlugReset}>
            Tự tạo lại theo tiêu đề
          </button>
        )}
        <details>
          <summary>Tùy chọn khác</summary>
          <label>
            Địa chỉ gốc (canonical)
            <input className="bs-input" value={seo.canonical ?? ""} placeholder="Chỉ điền khi bài đăng lại từ nơi khác" onChange={(e) => set({ seo: { ...seo, canonical: e.target.value.trim() } })} />
            {seo.canonical && !/^https?:/.test(safeUrl(seo.canonical) ?? "") && <span className="bs-error">Cần địa chỉ đầy đủ, bắt đầu bằng https://</span>}
          </label>
          <span className="bs-label">Ảnh khi chia sẻ (để trống = ảnh đại diện)</span>
          {photo(seo.shareAssetId, "share", () => set({ seo: { ...seo, shareAssetId: null } }), "Chọn ảnh chia sẻ")}
          <label className="bs-check">
            <input type="checkbox" checked={!!seo.noindex} onChange={(e) => set({ seo: { ...seo, noindex: e.target.checked } })} />
            Không cho Google hiện bài này
          </label>
        </details>
      </section>
      <section>
        <h3>Gợi ý trước khi đăng</h3>
        {tips.length ? (
          <ul className="bs-tips">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        ) : (
          <p className="bs-note">Các mục cơ bản đã đủ. Đây là gợi ý, không phải cam kết thứ hạng.</p>
        )}
        <p className="bs-note">
          {check.words} chữ · {check.images} ảnh
        </p>
      </section>
    </fieldset>
  );
}

/* ---------- Trợ lý AI ---------- */
type Tasks = Record<AiTask, { label: string; kind: string; needsText: boolean }>;
type Brief = { topic: string; audience: string; goal: string; tone: string; keywords: string; brand: string; sources: string };
const emptyBrief: Brief = { topic: "", audience: "", goal: "", tone: "", keywords: "", brand: "", sources: "" };

type Proposal = { task: AiTask; result: AiResult; /** the words sent were a selection */ part: boolean; before: string };

export function AiPanel({ editor, siteId, tasks, status, title, assets, onTitle, onSeo, onInsert, onBeforeReplace, canUse }: { editor: Editor; siteId: string; tasks: Tasks; status: { ready: boolean; model?: string }; title: string; assets: ReadonlyMap<string, AssetView>; onTitle: (t: string) => void; onSeo: (title: string, description: string) => void; /** place blocks where the person chose, or let them choose */ onInsert: (blocks: DocNode[]) => void; /** keep a version before the whole text is replaced */ onBeforeReplace: () => Promise<boolean>; canUse: boolean }) {
  const [brief, setBrief] = useState<Brief>(emptyBrief);
  const [busy, setBusy] = useState<AiTask | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<{ text: string; task: AiTask } | null>(null);
  const [got, setGot] = useState<Proposal | null>(null);
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState(false);
  const [fresh, setFresh] = useState(true);
  const stop = useRef<AbortController | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      setSelected(!editor.state.selection.empty && !!editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to).trim());
      setFresh(aiFresh(editor.state));
    };
    update();
    editor.on("transaction", update);
    return () => void editor.off("transaction", update);
  }, [editor]);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);
  useEffect(
    () => () => {
      stop.current?.abort();
      if (!editor.isDestroyed) editor.view.dispatch(setBookmarks(editor.state.tr, { ai: null }));
    },
    [editor],
  );
  useEffect(() => {
    if (got) box.current?.scrollIntoView({ block: "nearest" });
  }, [got]);

  const mark = (ai: { from: number; to: number; original: string } | null) => editor.view.dispatch(setBookmarks(editor.state.tr, { ai }));
  const discard = () => {
    setGot(null);
    if (!editor.isDestroyed) mark(null);
  };

  async function run(task: AiTask) {
    const { state } = editor;
    const { from, to, empty } = state.selection;
    const part = tasks[task].needsText && tasks[task].kind === "blocks" && !empty && !!state.doc.textBetween(from, to).trim();
    const content = part ? { type: "doc", content: cleanDoc({ type: "doc", content: state.doc.slice(from, to).content.toJSON() }).content } : tasks[task].needsText ? state.doc.toJSON() : undefined;
    const before = JSON.stringify(state.doc.toJSON());
    mark(part ? { from, to, original: rangeText(state.doc, from, to) } : null);
    setGot(null);
    setError(null);
    setNote("");
    setSeconds(0);
    setBusy(task);
    stop.current = new AbortController();
    try {
      const result = await call<AiResult>("POST", `sites/${siteId}/ai`, { task, brief, title, content }, stop.current.signal);
      setGot({ task, result, part, before });
    } catch (e) {
      if (!stop.current.signal.aborted) setError({ text: messageOf(e), task });
      if (!editor.isDestroyed) mark(null);
    }
    setBusy(null);
  }

  /** put the proposal over exactly the words that were sent */
  function replacePart(blocks: DocNode[]) {
    const { ai } = bookmarks(editor.state);
    if (!ai || !aiFresh(editor.state)) return;
    const { tr, doc, schema } = editor.state;
    const old = doc.slice(ai.from, ai.to);
    const open = Slice.maxOpen(doc.type.create(null, toNodes(schema, blocks)).content);
    tr.replace(ai.from, ai.to, new Slice(open.content, Math.min(old.openStart, open.openStart), Math.min(old.openEnd, open.openEnd)));
    editor.view.dispatch(tr);
    discard();
    setNote("Đã thay đoạn đã chọn. Bấm Hoàn tác nếu muốn quay lại.");
  }
  async function replaceAll(p: Proposal, blocks: DocNode[]) {
    if (JSON.stringify(editor.state.doc.toJSON()) !== p.before) return;
    if (!(await onBeforeReplace())) return setNote("Chưa lưu được bản hiện tại nên chưa thay nội dung. Kiểm tra trạng thái lưu rồi thử lại.");
    if (JSON.stringify(editor.state.doc.toJSON()) !== p.before) return setNote("Bài vừa thay đổi nên kết quả này không còn khớp. Hãy chạy lại.");
    const { tr, doc, schema } = editor.state;
    tr.replaceWith(0, doc.content.size, toNodes(schema, blocks));
    editor.view.dispatch(tr);
    discard();
    setNote("Đã áp dụng. Bản trước vẫn có trong Lịch sử, hoặc bấm Hoàn tác.");
  }
  /** photo places go right under the heading the AI named; places it could not match are left for the person */
  function addPlaces(places: { after: string; hint: string }[]) {
    const { tr, doc, schema } = editor.state;
    const missed: DocNode[] = [];
    const found: { at: number; hint: string }[] = [];
    for (const p of places) {
      let at = -1;
      let hit = false;
      doc.forEach((n, pos) => {
        if (hit && at < 0) at = pos + n.nodeSize; // after the first block of that section
        if (!hit && n.type.name === "heading" && n.textContent.trim().toLowerCase() === p.after.toLowerCase()) hit = true;
      });
      if (hit) found.push({ at: at < 0 ? doc.content.size : at, hint: p.hint });
      else missed.push(figure({ hint: p.hint }));
    }
    for (const f of found.sort((a, b) => b.at - a.at)) tr.insert(f.at, toNodes(schema, [figure({ hint: f.hint })]));
    if (found.length) editor.view.dispatch(tr);
    discard();
    setNote(`Đã tạo ${found.length} vị trí ảnh trong đúng mục.${missed.length ? ` ${missed.length} gợi ý không khớp mục nào — hãy chọn vị trí.` : ""}`);
    if (missed.length) onInsert(missed);
  }

  const field = (key: keyof Brief, label: string, placeholder: string, rows = 0) => (
    <label>
      {label}
      {rows ? <textarea className="bs-input" rows={rows} value={brief[key]} placeholder={placeholder} onChange={(e) => setBrief({ ...brief, [key]: e.target.value })} /> : <input className="bs-input" value={brief[key]} placeholder={placeholder} onChange={(e) => setBrief({ ...brief, [key]: e.target.value })} />}
    </label>
  );
  const button = (t: AiTask) => (
    <button key={t} type="button" className="bs-btn bs-quiet" disabled={!!busy || !canUse} onMouseDown={(e) => e.preventDefault()} onClick={() => void run(t)}>
      {tasks[t].label}
    </button>
  );
  const stale = !!got && (got.part ? !fresh : false);
  return (
    <div className="bs-fields">
      {!status.ready && (
        <p className="bs-warnbox" role="status">
          AI chưa được cấu hình trên máy chủ (thiếu khóa API). Bạn vẫn viết, chèn ảnh, lưu và đăng bài bình thường.
        </p>
      )}
      <fieldset disabled={!status.ready || !canUse}>
        <section>
          <h3>Viết mới</h3>
          {field("topic", "Chủ đề", "Bài nói về điều gì?")}
          {field("keywords", "Từ khóa", "Cách nhau bằng dấu phẩy")}
          <details>
            <summary>Thêm yêu cầu (người đọc, giọng văn, nguồn…)</summary>
            {field("audience", "Người đọc", "Ví dụ: gia đình có trẻ nhỏ")}
            {field("goal", "Mục tiêu", "Ví dụ: để khách gọi tư vấn")}
            {field("tone", "Giọng văn", "Ví dụ: thân thiện, ngắn gọn")}
            {field("brand", "Thông tin thương hiệu cho bài này", "Bổ sung cho hồ sơ thương hiệu của website", 2)}
            {field("sources", "Tài liệu nguồn", "Dán thông tin đúng để AI dựa vào. Thiếu dữ kiện, AI sẽ ghi [cần xác minh]", 4)}
          </details>
          <div className="bs-wrap">{(["outline", "draft", "titles", "intro", "cta"] as const).map(button)}</div>
        </section>
        <section>
          <h3>Sửa chữ có sẵn</h3>
          <p className="bs-note">{selected ? "Sẽ chỉ xử lý đoạn đang bôi đen." : "Chưa bôi đen đoạn nào: AI sẽ xử lý cả bài và cho bạn xem trước."}</p>
          <div className="bs-wrap">{(["shorten", "clarify", "proofread"] as const).map(button)}</div>
        </section>
        <section>
          <h3>Ảnh và SEO</h3>
          <div className="bs-wrap">{(["images", "seo"] as const).map(button)}</div>
        </section>
      </fieldset>
      {busy && (
        <p className="bs-warnbox" role="status">
          {tasks[busy].label}: đang chờ AI… {seconds} giây{" "}
          <button type="button" className="bs-link" onClick={() => stop.current?.abort()}>
            Hủy
          </button>
        </p>
      )}
      {error && (
        <p className="bs-error" role="alert">
          {error.text}{" "}
          <button type="button" className="bs-link" onClick={() => void run(error.task)}>
            Thử lại
          </button>
        </p>
      )}
      {note && (
        <p className="bs-note" role="status">
          {note}
        </p>
      )}
      {got && (
        <div className="bs-result" ref={box} data-testid="ai-result">
          <header>
            <b>{tasks[got.task].label} — đề xuất</b>
            <button type="button" className="bs-tool" aria-label="Bỏ qua" onClick={discard}>
              <Icon name="close" size={16} />
            </button>
          </header>
          {got.result.kind === "lines" &&
            got.result.lines.map((l) => (
              <div key={l} className="bs-line">
                <span>{l}</span>
                <button type="button" className="bs-link" onClick={() => (onTitle(l), setNote("Đã đổi tiêu đề."), discard())}>
                  Dùng làm tiêu đề
                </button>
              </div>
            ))}
          {got.result.kind === "seo" && (
            <>
              <p>
                <b>{got.result.title}</b>
              </p>
              <p>{got.result.description}</p>
              <div className="bs-wrap">
                <button type="button" className="bs-btn" onClick={() => got.result.kind === "seo" && (onSeo(got.result.title, got.result.description), setNote("Đã điền vào mục SEO."), discard())}>
                  Dùng cho SEO
                </button>
                <button type="button" className="bs-btn bs-quiet" onClick={discard}>
                  Bỏ qua
                </button>
              </div>
            </>
          )}
          {got.result.kind === "images" && (
            <>
              <ul className="bs-tips">
                {got.result.places.map((p, i) => (
                  <li key={i}>
                    <b>{p.after}</b>: {p.hint}
                  </li>
                ))}
              </ul>
              <div className="bs-wrap">
                <button type="button" className="bs-btn" onClick={() => got.result.kind === "images" && addPlaces(got.result.places)}>
                  Tạo các vị trí ảnh này
                </button>
                <button type="button" className="bs-btn bs-quiet" onClick={discard}>
                  Bỏ qua
                </button>
              </div>
            </>
          )}
          {got.result.kind === "blocks" && (
            <>
              <Proposed blocks={got.result.blocks} assets={assets} />
              {stale && <p className="bs-warnbox">Đoạn gốc đã thay đổi sau khi gửi cho AI, nên không thể thay tự động. Bạn vẫn có thể chèn kết quả vào chỗ khác.</p>}
              <div className="bs-wrap">
                {got.part && (
                  <button type="button" className="bs-btn" disabled={stale} onClick={() => got.result.kind === "blocks" && replacePart(got.result.blocks)}>
                    Thay đoạn đã chọn
                  </button>
                )}
                <button type="button" className={`bs-btn ${got.part ? "bs-quiet" : ""}`} onClick={() => got.result.kind === "blocks" && (onInsert(withoutPhotos(got.result.blocks, tasks[got.task].needsText)), discard())}>
                  Chèn tại vị trí chọn
                </button>
                {!got.part && got.task !== "intro" && got.task !== "cta" && (
                  <button type="button" className="bs-btn bs-quiet" onClick={() => got.result.kind === "blocks" && void replaceAll(got, got.result.blocks)}>
                    Thay toàn bộ nội dung
                  </button>
                )}
                <button type="button" className="bs-btn bs-quiet" onClick={discard}>
                  Bỏ qua
                </button>
              </div>
            </>
          )}
          <p className="bs-note">AI có thể sai. Hãy đọc lại và kiểm tra dữ kiện trước khi đăng.</p>
        </div>
      )}
    </div>
  );
}
/** inserting a rewrite elsewhere copies the words only: photos stay where they are */
const withoutPhotos = (blocks: DocNode[], rewrite: boolean) => (rewrite ? blocks.filter((b) => !["figure", "gallery"].includes(b.type)) : blocks);

function Proposed({ blocks, assets }: { blocks: DocNode[]; assets: ReadonlyMap<string, AssetView> }) {
  const html = useMemo(() => {
    // an empty photo place prints nothing on a website; here the person should see where it would go
    const shown = blocks.map((b): DocNode => (b.type === "figure" && !b.attrs?.assetId ? { type: "callout", attrs: { tone: "tip" }, content: [{ type: "paragraph", content: [{ type: "text", text: `Vị trí ảnh: ${b.attrs?.hint || "chưa có gợi ý"}` }] }] } : b));
    return renderBody({ type: "doc", content: shown }, { asset: (id) => (assets.has(id) ? { src: photoUrl(id, "sm"), width: assets.get(id)!.width, height: assets.get(id)!.height } : null) });
  }, [blocks, assets]);
  const places = countSlots(blocks);
  return (
    <>
      <div className="bs-proposed" dangerouslySetInnerHTML={{ __html: html }} />
      {places > 0 && <p className="bs-note">{places} vị trí ảnh sẽ nằm đúng trong các mục.</p>}
    </>
  );
}
