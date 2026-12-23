"use client";

import { startTransition, useActionState, useState } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { UploadField } from "@/components/admin/upload-field";
import { Alert, Button, Field, Input, More, Segmented, Select, StepCard, Textarea, Toggle } from "@/components/admin/ui";
import type { ActionState } from "@/lib/admin/action";
import { deleteService, saveItinerary, saveService } from "./actions";

export type ServiceValues = {
  id?: string;
  type: string;
  name: string;
  nameVi: string;
  nameKo: string | null;
  duration: string | null;
  durationVi: string | null;
  durationKo: string | null;
  description: string | null;
  descriptionVi: string | null;
  descriptionKo: string | null;
  image: string | null;
  days: number | null;
  price: number | null;
  active: boolean;
  featured: boolean;
  joinTour: boolean;
  sortOrder: number;
};

export type TourKindValue = "day" | "multi" | "join";
const autoDuration = (kind: TourKindValue, days: number) => (kind === "multi" ? `${days} ngày ${days - 1} đêm` : "Cả ngày");
const isAutoDuration = (v: string) => !v.trim() || v === "Cả ngày" || /^\d+ ngày \d+ đêm$/.test(v.trim());

/**
 * Step 1 of the tour editor: the kind of tour, its name, length, a short description and the cover photo. Only the name
 * is required; price, order, product type and code are folded under "Tùy chọn nâng cao".
 */
export function ServiceForm({ values, images, kind: initialKind, days: initialDays }: { values: ServiceValues; images: string[]; kind: TourKindValue; days: number }) {
  const [image, setImage] = useState(values.image ?? "");
  const [kind, setKind] = useState<TourKindValue>(initialKind);
  const [days, setDays] = useState(Math.max(2, initialDays));
  const [name, setName] = useState(values.nameVi);
  const [duration, setDuration] = useState(values.durationVi ?? (values.id ? "" : autoDuration(initialKind, Math.max(2, initialDays))));
  const [description, setDescription] = useState(values.descriptionVi ?? "");
  const pickKind = (k: TourKindValue) => {
    setKind(k);
    if (isAutoDuration(duration)) setDuration(autoDuration(k, days));
  };
  const pickDays = (n: number) => {
    setDays(n);
    if (isAutoDuration(duration)) setDuration(autoDuration("multi", n));
  };
  return (
    <EntityForm action={saveService} id={values.id} back="/admin/services" submitLabel={values.id ? "Lưu thông tin tour" : "Tạo tour"} bare>
      {(e) => (
        <StepCard step={1} title="Thông tin tour" hint="Chỉ bắt buộc tên tour. Nhập tiếng Việt — website tự dịch sang tiếng Anh và tiếng Hàn.">
          <input type="hidden" name="name" value={values.name} />
          <input type="hidden" name="nameKo" value={values.nameKo ?? ""} />
          <input type="hidden" name="duration" value={values.duration ?? ""} />
          <input type="hidden" name="durationKo" value={values.durationKo ?? ""} />
          <input type="hidden" name="description" value={values.description ?? ""} />
          <input type="hidden" name="descriptionKo" value={values.descriptionKo ?? ""} />
          {/* the kind decides the length and the Tour ghép flag */}
          <input type="hidden" name="days" value={kind === "multi" ? String(days) : "1"} />
          <input type="hidden" name="joinTour" value={kind === "join" ? "on" : ""} />
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,40%)] 2xl:grid-cols-[minmax(0,1fr)_560px]">
            <div className="flex flex-col gap-5">
              <div>
                <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted">Loại tour</span>
                <Segmented
                  name="kind"
                  value={kind}
                  onChange={pickKind}
                  options={[
                    { value: "day", label: "Daily tour", hint: "Đi về trong ngày · xe riêng + HDV" },
                    { value: "multi", label: "Tour dài ngày", hint: "Từ 2 ngày · xe riêng + HDV" },
                    { value: "join", label: "Tour ghép", hint: "Ghép khách lẻ · khởi hành hằng ngày" },
                  ]}
                />
              </div>
              <div className={`grid gap-4 ${kind === "multi" ? "sm:grid-cols-[minmax(0,1fr)_200px]" : ""}`}>
                <Field label="Tên tour *" error={e.nameVi}>
                  <Input name="nameVi" defaultValue={values.nameVi} onChange={(ev) => setName(ev.target.value)} required placeholder="VD: Bà Nà Hills – Cầu Vàng" className="py-2.5 text-base" />
                </Field>
                {kind === "multi" && (
                  <Field label="Số ngày" error={e.days}>
                    <Select value={String(days)} onChange={(ev) => pickDays(Number(ev.target.value))} className="py-2.5">
                      {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <option key={n} value={n}>
                          {n} ngày {n - 1} đêm
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
              </div>
              <Field label="Thời lượng hiển thị" error={e.durationVi} hint="Tự điền theo loại tour — sửa nếu cần, VD: “8 tiếng”.">
                <Input name="durationVi" value={duration} onChange={(ev) => setDuration(ev.target.value)} placeholder="Cả ngày" />
              </Field>
              <Field label="Mô tả ngắn" error={e.descriptionVi} hint="2–3 câu hiện dưới tên tour.">
                <Textarea name="descriptionVi" rows={3} defaultValue={values.descriptionVi ?? ""} onChange={(ev) => setDescription(ev.target.value)} placeholder="VD: Ngắm Cầu Vàng, vui chơi Fantasy Park, ăn trưa buffet trên đỉnh Bà Nà." />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Toggle name="active" defaultChecked={values.active} label="Hiện trên website" hint="Tắt để ẩn tour mà vẫn giữ dữ liệu" />
                {kind !== "join" && <Toggle name="featured" defaultChecked={values.featured} label="Best seller" hint="Đưa lên mục nổi bật ở trang chủ" />}
              </div>
              <More label="Tùy chọn nâng cao (giá, thứ tự, mã tour)" open={["slug", "type", "sortOrder", "price"].some((k) => e[k])} filled={values.price ? 1 : 0}>
                <Field label="Giá nội bộ (VND)" error={e.price} hint="Website luôn ghi “Liên hệ”.">
                  <Input name="price" type="number" min={0} step={1000} inputMode="numeric" defaultValue={values.price ?? ""} />
                </Field>
                <Field label="Thứ tự hiển thị" error={e.sortOrder} hint="Số nhỏ đứng trước">
                  <Input name="sortOrder" type="number" min={0} defaultValue={values.sortOrder} />
                </Field>
                <Field label="Loại sản phẩm" error={e.type}>
                  <Select name="type" defaultValue={values.type}>
                    <option value="tour">Tour</option>
                    <option value="transfer">Xe / đưa đón (ẩn trên web)</option>
                  </Select>
                </Field>
                {!values.id && (
                  <Field label="Mã tour (đường dẫn)" error={e.slug} hint="Để trống = tự tạo từ tên">
                    <Input name="slug" placeholder="ba-na-hills" />
                  </Field>
                )}
              </More>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Ảnh đại diện</span>
              <UploadField
                kind="image"
                stacked
                name="image"
                value={image}
                onChange={setImage}
                label={name}
                library={images}
                overlay={
                  <>
                    {duration && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs backdrop-blur">{duration}</span>}
                    <p className="mt-2 font-serif text-xl font-semibold leading-tight">{name || "Tên tour"}</p>
                    {description && <p className="mt-1 line-clamp-2 text-sm text-white/85">{description}</p>}
                  </>
                }
              />
              <p className="mt-2 text-xs text-muted">Xem trước đúng như đầu trang tour trên website.</p>
              {e.image && <p className="mt-2 text-xs text-rose-700">{e.image}</p>}
            </div>
          </div>
        </StepCard>
      )}
    </EntityForm>
  );
}

export function DeleteService({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deleteService} id={id} what={`dịch vụ “${name}”`} />;
}

type Day = { title: string; titleVi: string; titleKo: string | null; details: string; detailsVi: string; detailsKo: string | null; image: string | null };

const emptyDay = (): Day => ({ title: "", titleVi: "", titleKo: null, details: "", detailsVi: "", detailsKo: null, image: null });

/**
 * Day-by-day programme of a multi-day tour (or the stops of an old day tour): a title, what happens and a photo per day.
 * Saves the whole ordered list at once.
 */
export function ItineraryEditor({
  serviceId,
  initial,
  images,
  step,
  title = "Lịch trình từng ngày",
  unit = "Ngày",
}: {
  serviceId: string;
  initial: Day[];
  images: string[];
  step: number;
  title?: string;
  unit?: string;
}) {
  const [days, setDays] = useState<Day[]>(initial);
  const [state, run, pending] = useActionState<ActionState, FormData>(saveItinerary, {});
  const update = (i: number, patch: Partial<Day>) => setDays((d) => d.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, by: number) =>
    setDays((d) => {
      const next = [...d];
      const [item] = next.splice(i, 1);
      next.splice(i + by, 0, item);
      return next;
    });
  const add = () => setDays((d) => [...d, emptyDay()]);

  return (
    <StepCard step={step} title={title} hint={`Mỗi ${unit.toLowerCase()}: tiêu đề, nội dung và một ảnh. Hiện trên trang chi tiết tour.`}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          const data = new FormData();
          data.set("serviceId", serviceId);
          data.set("days", JSON.stringify(days.filter((d) => d.titleVi.trim() || d.title.trim() || d.detailsVi.trim())));
          startTransition(() => run(data));
        }}
      >
        {state.message && <Alert tone={state.ok ? "green" : "red"}>{state.message}</Alert>}
        {days.length === 0 && (
          <button type="button" onClick={add} className="rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center text-muted hover:border-gold hover:text-ink">
            <b className="block text-base text-ink">+ Thêm {unit.toLowerCase()} 1</b>
            Chưa có lịch trình — bấm để bắt đầu.
          </button>
        )}
        {days.map((d, i) => (
          <article key={i} className="rounded-2xl border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink">
                {unit} {i + 1}
              </span>
              <span className="ml-auto flex gap-1">
                <Button type="button" variant="ghost" className="min-h-8 px-2" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Đưa ${unit.toLowerCase()} ${i + 1} lên`}>
                  ↑
                </Button>
                <Button type="button" variant="ghost" className="min-h-8 px-2" disabled={i === days.length - 1} onClick={() => move(i, 1)} aria-label={`Đưa ${unit.toLowerCase()} ${i + 1} xuống`}>
                  ↓
                </Button>
                <Button type="button" variant="ghost" className="min-h-8 px-2 text-rose-700" onClick={() => setDays((x) => x.filter((_, k) => k !== i))} aria-label={`Xóa ${unit.toLowerCase()} ${i + 1}`}>
                  ✕
                </Button>
              </span>
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div className="flex flex-col gap-3">
                <Input value={d.titleVi} onChange={(e) => update(i, { titleVi: e.target.value })} placeholder="Tiêu đề — VD: Đà Nẵng – Hội An" aria-label={`Tiêu đề ${unit.toLowerCase()} ${i + 1}`} className="font-medium" />
                <Textarea rows={4} value={d.detailsVi} onChange={(e) => update(i, { detailsVi: e.target.value })} placeholder="Nội dung — đi đâu, làm gì, ăn gì…" aria-label={`Nội dung ${unit.toLowerCase()} ${i + 1}`} />
              </div>
              <UploadField kind="image" compact value={d.image ?? ""} onChange={(path) => update(i, { image: path || null })} label={d.titleVi || d.title} library={images} />
            </div>
          </article>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {days.length > 0 ? (
            <Button type="button" variant="secondary" onClick={add}>
              + Thêm {unit.toLowerCase()}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Đang lưu…" : "Lưu lịch trình"}
          </Button>
        </div>
      </form>
    </StepCard>
  );
}
