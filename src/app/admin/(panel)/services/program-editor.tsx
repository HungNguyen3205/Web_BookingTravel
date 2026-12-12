"use client";

import { useState, useTransition } from "react";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { Alert, Button, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { imgPath } from "@/lib/media-url";
import { emptyProgramText, linesToList, scheduleToText, textToSchedule, type ProgramText, type TourProgram } from "@/lib/tour-program";
import { saveProgram } from "./actions";

type Lang = "vi" | "en" | "ko";
const LANGS: [Lang, string][] = [
  ["vi", "Tiếng Việt"],
  ["en", "English"],
  ["ko", "한국어"],
];
/** what the text boxes hold for one language */
type Draft = { tagline: string; schedule: string; included: string; activities: string; notIncluded: string; children: string };
const toDraft = (p?: ProgramText | null): Draft => {
  const v = p ?? emptyProgramText();
  return {
    tagline: v.tagline ?? "",
    schedule: scheduleToText(v.schedule),
    included: v.included.join("\n"),
    activities: v.activities.join("\n"),
    notIncluded: v.notIncluded,
    children: v.children.join("\n"),
  };
};
const fromDraft = (d: Draft): ProgramText | null => {
  const schedule = textToSchedule(d.schedule);
  if (!schedule.length) return null;
  return { tagline: d.tagline.trim(), schedule, included: linesToList(d.included), activities: linesToList(d.activities), notIncluded: d.notIncluded.trim(), children: linesToList(d.children) };
};

/**
 * Admin → Tour → "Chương trình tour": the programme of a day tour as on the printed flyer — hour by hour,
 * included, not included, children prices — per language, plus the tour's photo album. Saved on its own.
 */
export function ProgramEditor({ serviceId, initial, label }: { serviceId: string; initial: TourProgram | null; label: string }) {
  const [lang, setLang] = useState<Lang>("vi");
  const [drafts, setDrafts] = useState<Record<Lang, Draft>>({ vi: toDraft(initial?.vi), en: toDraft(initial?.en), ko: toDraft(initial?.ko) });
  const [minGuests, setMinGuests] = useState(initial?.minGuests ? String(initial.minGuests) : "");
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const [flyers, setFlyers] = useState({ vi: initial?.flyers?.vi ?? "", en: initial?.flyers?.en ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const d = drafts[lang];
  const set = (patch: Partial<Draft>) => setDrafts({ ...drafts, [lang]: { ...d, ...patch } });

  function save() {
    const program: TourProgram = {
      minGuests: Number(minGuests) || null,
      vi: fromDraft(drafts.vi),
      en: fromDraft(drafts.en),
      ko: fromDraft(drafts.ko),
      flyers: { vi: flyers.vi || null, en: flyers.en || null },
      photos,
    };
    startTransition(async () => {
      const r = await saveProgram(serviceId, program);
      setMsg({ ok: !!r.ok, text: r.message ?? "" });
    });
  }

  return (
    <Card title="Chương trình tour — lịch trình theo giờ, bao gồm, trẻ em, hình ảnh">
      <div className="flex flex-col gap-5 p-5">
        <p className="text-xs text-muted">
          Có lịch trình theo giờ thì trang tour hiện phần này thay cho “Lộ trình” chung. Ngôn ngữ nào để trống sẽ hiện bản tiếng Anh, không có thì tiếng Việt.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <div className="inline-flex rounded-xl border border-line bg-white p-1" role="tablist">
            {LANGS.map(([k, name]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={lang === k}
                onClick={() => setLang(k)}
                className={`rounded-lg px-3 py-1.5 text-sm ${lang === k ? "bg-night font-medium text-white" : "text-muted hover:text-ink"}`}
              >
                {name}
                {textToSchedule(drafts[k].schedule).length > 0 ? " ✓" : ""}
              </button>
            ))}
          </div>
          <Field label="Khởi hành từ (số khách)" className="w-48">
            <Input type="number" min={1} max={50} value={minGuests} onChange={(e) => setMinGuests(e.target.value)} placeholder="vd: 1" />
          </Field>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Lịch trình theo giờ" hint="Mỗi dòng: giờ | nội dung — vd: 07:30 - 08:30 | Xe đón khách tại khách sạn… Dòng không có “|” được nối vào bước trước." className="lg:col-span-2">
            <Textarea rows={10} value={d.schedule} onChange={(e) => set({ schedule: e.target.value })} lang={lang} className="font-mono text-[13px]" />
          </Field>
          <Field label="Dòng phụ dưới tiêu đề (không bắt buộc)">
            <Input value={d.tagline} onChange={(e) => set({ tagline: e.target.value })} lang={lang} placeholder="vd: Khởi hành muộn – Nhóm nhỏ – Không mua sắm" />
          </Field>
          <Field label="Không bao gồm">
            <Textarea rows={2} value={d.notIncluded} onChange={(e) => set({ notIncluded: e.target.value })} lang={lang} />
          </Field>
          <Field label="Dịch vụ bao gồm" hint="Mỗi dòng một mục">
            <Textarea rows={6} value={d.included} onChange={(e) => set({ included: e.target.value })} lang={lang} />
          </Field>
          <Field label="Giá trẻ em" hint="Mỗi dòng một mức">
            <Textarea rows={6} value={d.children} onChange={(e) => set({ children: e.target.value })} lang={lang} />
          </Field>
          <Field label="Các hoạt động (nếu có danh sách riêng)" hint="Mỗi dòng một hoạt động" className="lg:col-span-2">
            <Textarea rows={3} value={d.activities} onChange={(e) => set({ activities: e.target.value })} lang={lang} />
          </Field>
        </div>

        <div className="flex flex-col gap-3 border-t border-line pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <b className="text-sm text-ink">Album ảnh tour {photos.length ? `(${photos.length})` : ""}</b>
            <LibraryPickerButton accept="image" multiple uploadLabel={label} onPick={(paths) => setPhotos([...photos, ...paths.filter((p) => !photos.includes(p))].slice(0, 40))} label="📚 Thêm ảnh từ kho / tải lên" />
            <span className="text-xs text-muted">Ảnh khách đi tour, ảnh người mẫu tại điểm đến… hiện ở mục “Hình ảnh” trên trang tour.</span>
          </div>
          {photos.length > 0 && (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
              {photos.map((p, i) => (
                <li key={p} className="relative overflow-hidden rounded-lg border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img src={imgPath(p).replace(/^(\/media\/.+)\.webp$/, "$1.sm.webp")} alt="" className="aspect-square w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 flex justify-between bg-white/85 px-1 text-xs">
                    <button type="button" disabled={i === 0} onClick={() => setPhotos(move(photos, i, i - 1))} className="disabled:opacity-30" aria-label="Lên trước">
                      ←
                    </button>
                    <button type="button" onClick={() => setPhotos(photos.filter((x) => x !== p))} className="text-rose-700" aria-label="Gỡ ảnh">
                      ✕
                    </button>
                    <button type="button" disabled={i === photos.length - 1} onClick={() => setPhotos(move(photos, i, i + 1))} className="disabled:opacity-30" aria-label="Ra sau">
                      →
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Ảnh lịch trình in sẵn — bản tiếng Việt (không bắt buộc)</span>
              <UploadField kind="image" compact value={flyers.vi} onChange={(v) => setFlyers({ ...flyers, vi: v })} label={`${label} lich trinh`} />
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Ảnh lịch trình in sẵn — bản tiếng Anh (không bắt buộc)</span>
              <UploadField kind="image" compact value={flyers.en} onChange={(v) => setFlyers({ ...flyers, en: v })} label={`${label} programme`} />
            </div>
          </div>
        </div>

        {msg && <Alert tone={msg.ok ? "green" : "amber"}>{msg.text}</Alert>}
        <div>
          <Button type="button" disabled={pending} onClick={save}>
            {pending ? "Đang lưu…" : "Lưu chương trình tour"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}
