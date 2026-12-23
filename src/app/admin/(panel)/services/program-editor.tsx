"use client";

import { useState, useTransition } from "react";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { Alert, Button, Field, Input, More, StepCard, Textarea } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { imgPath } from "@/lib/media-url";
import { linesToList, type ProgramStep, type ProgramText, type TourProgram } from "@/lib/tour-program";
import { saveProgram } from "./actions";

/** what the boxes hold for the Vietnamese programme (the site translates it) */
type Draft = { tagline: string; schedule: ProgramStep[]; included: string; activities: string; notIncluded: string; children: string };
const toDraft = (p?: ProgramText | null): Draft => ({
  tagline: p?.tagline ?? "",
  schedule: p?.schedule.length ? p.schedule.map((s) => ({ ...s })) : [{ time: "", text: "" }],
  included: (p?.included ?? []).join("\n"),
  activities: (p?.activities ?? []).join("\n"),
  notIncluded: p?.notIncluded ?? "",
  children: (p?.children ?? []).join("\n"),
});
const fromDraft = (d: Draft): ProgramText | null => {
  const schedule = d.schedule.map((s) => ({ time: s.time.trim(), text: s.text.trim() })).filter((s) => s.text);
  if (!schedule.length) return null;
  return { tagline: d.tagline.trim(), schedule, included: linesToList(d.included), activities: linesToList(d.activities), notIncluded: d.notIncluded.trim(), children: linesToList(d.children) };
};

/**
 * The tour's programme (services.program), shown as numbered steps of the tour editor:
 * - "Lịch trình theo giờ" (day tours and Tour ghép): one row per time slot, what is included; the rest folded away;
 * - "Hình ảnh": the photo album, and for a Tour ghép the printed flyers (VI + EN) shown on the Tour ghép page.
 * Both save the same programme. English / Korean blocks already stored are kept as they are.
 */
export function ProgramEditor({
  serviceId,
  initial,
  label,
  step,
  schedule: withSchedule,
  flyers: withFlyers,
}: {
  serviceId: string;
  initial: TourProgram | null;
  label: string;
  /** number of the first step shown */
  step: number;
  /** show the hour-by-hour programme */
  schedule: boolean;
  /** show the printed flyers (Tour ghép) */
  flyers: boolean;
}) {
  const [d, setD] = useState<Draft>(toDraft(initial?.vi));
  const [minGuests, setMinGuests] = useState(initial?.minGuests ? String(initial.minGuests) : "");
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const [flyers, setFlyers] = useState({ vi: initial?.flyers?.vi ?? "", en: initial?.flyers?.en ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string; at: "schedule" | "media" } | null>(null);
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState<"schedule" | "media" | null>(null);
  const set = (patch: Partial<Draft>) => setD({ ...d, ...patch });
  const setRow = (i: number, patch: Partial<ProgramStep>) => set({ schedule: d.schedule.map((r, k) => (k === i ? { ...r, ...patch } : r)) });

  function save(at: "schedule" | "media") {
    const program: TourProgram = {
      minGuests: Number(minGuests) || null,
      vi: fromDraft(d),
      en: initial?.en ?? null,
      ko: initial?.ko ?? null,
      flyers: { vi: flyers.vi || null, en: flyers.en || null },
      photos,
    };
    setSaving(at);
    startTransition(async () => {
      const r = await saveProgram(serviceId, program);
      setSaving(null);
      setMsg({ ok: !!r.ok, text: r.message ?? "", at });
    });
  }
  const notice = (at: "schedule" | "media") => msg?.at === at && <Alert tone={msg.ok ? "green" : "amber"}>{msg.text}</Alert>;
  const extras = [d.tagline, minGuests, d.children, d.activities, d.notIncluded].filter((v) => v.trim()).length;

  return (
    <>
      {withSchedule && (
        <StepCard step={step} title="Lịch trình theo giờ" hint="Mỗi dòng một mốc: giờ bên trái, việc làm bên phải. Hiện trên trang tour như tờ lịch trình in sẵn.">
          <div className="flex flex-col gap-5">
            <ol className="flex flex-col gap-2">
              {d.schedule.map((row, i) => (
                <li key={i} className="grid grid-cols-[110px_minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
                  <Input value={row.time} onChange={(e) => setRow(i, { time: e.target.value })} placeholder="07:30 – 08:30" aria-label={`Giờ mốc ${i + 1}`} className="font-mono text-[13px]" />
                  <Textarea
                    rows={1}
                    value={row.text}
                    onChange={(e) => setRow(i, { text: e.target.value })}
                    placeholder={i === 0 ? "VD: Xe đón khách tại khách sạn ở trung tâm Đà Nẵng" : "Việc làm ở mốc này"}
                    aria-label={`Nội dung mốc ${i + 1}`}
                    className="min-h-[38px] resize-y [field-sizing:content]"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-[38px] px-2 text-rose-700"
                    onClick={() => set({ schedule: d.schedule.length > 1 ? d.schedule.filter((_, k) => k !== i) : [{ time: "", text: "" }] })}
                    aria-label={`Xóa mốc ${i + 1}`}
                  >
                    ✕
                  </Button>
                </li>
              ))}
            </ol>
            <div>
              <Button type="button" variant="secondary" onClick={() => set({ schedule: [...d.schedule, { time: "", text: "" }] })}>
                + Thêm mốc giờ
              </Button>
            </div>

            <Field label="Dịch vụ bao gồm" hint="Mỗi dòng một mục.">
              <Textarea rows={4} value={d.included} onChange={(e) => set({ included: e.target.value })} placeholder={"Xe đưa đón đời mới\nHướng dẫn viên\nVé tham quan\nNước suối"} />
            </Field>

            <More label="Thêm chi tiết (không bắt buộc)" filled={extras} columns={2}>
              <Field label="Dòng phụ dưới tên tour">
                <Input value={d.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="Khởi hành muộn – Nhóm nhỏ – Không mua sắm" />
              </Field>
              <Field label="Khởi hành từ (số khách)">
                <Input type="number" min={1} max={50} value={minGuests} onChange={(e) => setMinGuests(e.target.value)} placeholder="1" />
              </Field>
              <Field label="Giá trẻ em" hint="Mỗi dòng một mức.">
                <Textarea rows={3} value={d.children} onChange={(e) => set({ children: e.target.value })} placeholder={"Dưới 1m: miễn phí\n1m – 1m4: 75% giá vé"} />
              </Field>
              <Field label="Không bao gồm">
                <Textarea rows={3} value={d.notIncluded} onChange={(e) => set({ notIncluded: e.target.value })} placeholder="Chi phí cá nhân, đồ uống ngoài chương trình…" />
              </Field>
              <Field label="Danh sách hoạt động riêng" hint="Chỉ dùng cho tour có nhiều hoạt động (VD: lặn biển). Mỗi dòng một hoạt động." className="col-span-full">
                <Textarea rows={3} value={d.activities} onChange={(e) => set({ activities: e.target.value })} />
              </Field>
            </More>

            {notice("schedule")}
            <div className="flex justify-end">
              <Button type="button" disabled={pending} onClick={() => save("schedule")}>
                {saving === "schedule" ? "Đang lưu…" : "Lưu lịch trình"}
              </Button>
            </div>
          </div>
        </StepCard>
      )}

      <StepCard
        step={withSchedule ? step + 1 : step}
        title="Hình ảnh"
        hint={withFlyers ? "Ảnh lịch trình in sẵn hiện trên trang Tour ghép; album hiện ở mục “Hình ảnh” của trang tour." : "Ảnh khách đi tour, ảnh tại điểm đến… hiện ở mục “Hình ảnh” của trang tour."}
      >
        <div className="flex flex-col gap-6">
          {withFlyers && (
            <div>
              <b className="mb-3 block text-sm text-ink">Ảnh lịch trình in sẵn</b>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div>
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Tiếng Việt — cho khách Việt</span>
                  <UploadField kind="image" stacked value={flyers.vi} onChange={(v) => setFlyers({ ...flyers, vi: v })} label={`${label} lich trinh`} />
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Tiếng Anh — cho khách nước ngoài</span>
                  <UploadField kind="image" stacked value={flyers.en} onChange={(v) => setFlyers({ ...flyers, en: v })} label={`${label} itinerary`} />
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">Chỉ có một ảnh thì ảnh đó dùng cho mọi khách. Chưa có ảnh thì trang Tour ghép hiện ảnh đại diện của tour.</p>
            </div>
          )}

          <div>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <b className="text-sm text-ink">Album ảnh {photos.length ? `(${photos.length})` : ""}</b>
              <LibraryPickerButton accept="image" multiple uploadLabel={label} onPick={(paths) => setPhotos([...photos, ...paths.filter((p) => !photos.includes(p))].slice(0, 40))} label="+ Thêm ảnh (từ kho hoặc tải lên)" />
            </div>
            {photos.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-8">
                {photos.map((p, i) => (
                  <li key={p} className="group relative overflow-hidden rounded-xl border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                    <img src={imgPath(p).replace(/^(\/media\/.+)\.webp$/, "$1.sm.webp")} alt="" className="aspect-square w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 flex justify-between bg-white/90 px-1.5 py-0.5 text-xs">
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
            ) : (
              <p className="rounded-2xl border-2 border-dashed border-line px-4 py-6 text-center text-sm text-muted">Chưa có ảnh trong album.</p>
            )}
          </div>

          {notice("media")}
          <div className="flex justify-end">
            <Button type="button" disabled={pending} onClick={() => save("media")}>
              {saving === "media" ? "Đang lưu…" : "Lưu hình ảnh"}
            </Button>
          </div>
        </div>
      </StepCard>
    </>
  );
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}
