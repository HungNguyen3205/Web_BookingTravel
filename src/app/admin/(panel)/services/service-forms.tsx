"use client";

import { startTransition, useActionState, useState } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { UploadField } from "@/components/admin/upload-field";
import { Alert, Button, Card, Field, Input, More, Select, Textarea } from "@/components/admin/ui";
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
  sortOrder: number;
};

export function ServiceForm({ values, images }: { values: ServiceValues; images: string[] }) {
  const [image, setImage] = useState(values.image ?? "");
  const [days, setDays] = useState(values.days ?? 0);
  const [name, setName] = useState(values.name);
  return (
    <EntityForm action={saveService} id={values.id} back="/admin/services" bare>
      {(e) => (
        <>
          <Card>
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Tên tour (Tiếng Việt)" error={e.nameVi} className="sm:col-span-2">
                <Input name="nameVi" defaultValue={values.nameVi} required />
              </Field>
              <Field label="Tên (English)" error={e.name} hint="Để trống = dùng tên tiếng Việt" className="sm:col-span-2">
                <Input name="name" defaultValue={values.name} onBlur={(ev) => setName(ev.target.value)} />
              </Field>
              <Field label="Giá (VND)" error={e.price} hint="Để trống = “Báo giá theo yêu cầu”">
                <Input name="price" type="number" min={0} step={1000} inputMode="numeric" defaultValue={values.price ?? ""} />
              </Field>
              <Field label="Số ngày" error={e.days} hint={days > 1 ? `Thẻ ${days}N${days - 1}Đ` : undefined}>
                <Select name="days" value={days ? String(days) : ""} onChange={(ev) => setDays(Number(ev.target.value) || 0)}>
                  <option value="">— Tự động —</option>
                  <option value="1">Trong ngày</option>
                  {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>
                      {n} ngày {n - 1} đêm
                    </option>
                  ))}
                </Select>
              </Field>
              <label className="flex items-center gap-2 self-center text-sm">
                <input type="checkbox" name="active" defaultChecked={values.active} className="h-4 w-4 accent-[#0b1e3a]" />
                Hiện trên website
              </label>
              <label className="flex items-center gap-2 self-center text-sm" title="Gắn thẻ vàng và đưa vào hàng “Tour bán chạy” (trang chủ hiện 2 tour đầu)">
                <input type="checkbox" name="featured" defaultChecked={values.featured} className="h-4 w-4 accent-[#0b1e3a]" />
                <b>Best seller</b>
              </label>
              <div className="col-span-full">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Ảnh đại diện</span>
                <UploadField kind="image" name="image" value={image} onChange={setImage} label={name} library={images} />
                {e.image && <p className="mt-2 text-xs text-rose-700">{e.image}</p>}
              </div>
              <More
                columns={3}
                label="Mô tả, thời lượng, tiếng Hàn… (không bắt buộc)"
                open={["slug", "type", "sortOrder", "nameKo", "duration", "durationVi", "durationKo", "description", "descriptionVi", "descriptionKo"].some((k) => e[k])}
                filled={[values.nameKo, values.duration, values.durationVi, values.durationKo, values.description, values.descriptionVi, values.descriptionKo].filter(Boolean).length}
              >
                <Field label="Mô tả ngắn (Tiếng Việt)" error={e.descriptionVi}>
                  <Textarea name="descriptionVi" rows={3} defaultValue={values.descriptionVi ?? ""} />
                </Field>
                <Field label="Mô tả ngắn (English)" error={e.description}>
                  <Textarea name="description" rows={3} defaultValue={values.description ?? ""} />
                </Field>
                <Field label="Mô tả ngắn (한국어)" error={e.descriptionKo}>
                  <Textarea name="descriptionKo" rows={3} defaultValue={values.descriptionKo ?? ""} lang="ko" />
                </Field>
                <Field label="Thời lượng (Tiếng Việt)" error={e.durationVi}>
                  <Input name="durationVi" defaultValue={values.durationVi ?? ""} placeholder="Cả ngày / 3 ngày 2 đêm" />
                </Field>
                <Field label="Thời lượng (English)" error={e.duration}>
                  <Input name="duration" defaultValue={values.duration ?? ""} placeholder="Full day" />
                </Field>
                <Field label="Thời lượng (한국어)" error={e.durationKo}>
                  <Input name="durationKo" defaultValue={values.durationKo ?? ""} lang="ko" />
                </Field>
                <Field label="Tên (한국어)" error={e.nameKo} hint="Để trống = tiếng Anh">
                  <Input name="nameKo" defaultValue={values.nameKo ?? ""} lang="ko" />
                </Field>
                <Field label="Loại" error={e.type}>
                  <Select name="type" defaultValue={values.type}>
                    <option value="tour">Tour</option>
                    <option value="transfer">Xe / đưa đón</option>
                  </Select>
                </Field>
                <Field label="Thứ tự hiển thị" error={e.sortOrder} hint="Số nhỏ đứng trước">
                  <Input name="sortOrder" type="number" min={0} defaultValue={values.sortOrder} />
                </Field>
                {!values.id && (
                  <Field label="Mã tour (đường dẫn)" error={e.slug} hint="Để trống = tự tạo từ tên">
                    <Input name="slug" placeholder="ba-na-hills" />
                  </Field>
                )}
              </More>
            </div>
          </Card>
        </>
      )}
    </EntityForm>
  );
}

export function DeleteService({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deleteService} id={id} what={`dịch vụ “${name}”`} />;
}

type Day = { title: string; titleVi: string; titleKo: string | null; details: string; detailsVi: string; detailsKo: string | null; image: string | null };

/** Ordered day-by-day editor; saves the whole list at once. */
export function ItineraryEditor({ serviceId, initial, images }: { serviceId: string; initial: Day[]; images: string[] }) {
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

  return (
    <Card title={`Lịch trình chi tiết (${days.length} ngày / chặng)`}>
      <form
        className="flex flex-col gap-4 p-5"
        onSubmit={(ev) => {
          ev.preventDefault();
          const data = new FormData();
          data.set("serviceId", serviceId);
          data.set("days", JSON.stringify(days));
          startTransition(() => run(data));
        }}
      >
        {state.message && <Alert tone={state.ok ? "green" : "red"}>{state.message}</Alert>}
        {days.length === 0 && <p className="text-sm text-muted">Thêm ngày cho tour nhiều ngày, hoặc thêm từng chặng cho tour trong ngày. Nội dung hiển thị trên trang chi tiết tour.</p>}
        {days.map((d, i) => (
          <fieldset key={i} className="rounded-2xl border border-line p-4">
            <legend className="px-2 font-serif text-lg font-semibold">Ngày / chặng {i + 1}</legend>
            <div className="grid gap-3 lg:grid-cols-3">
              <Field label="Tiêu đề" className="lg:col-span-3">
                <Input value={d.titleVi} onChange={(e) => update(i, { titleVi: e.target.value })} placeholder="Ví dụ: Cầu Vàng – Bà Nà" />
              </Field>
              <Field label="Chi tiết" className="lg:col-span-3">
                <Textarea rows={3} value={d.detailsVi} onChange={(e) => update(i, { detailsVi: e.target.value })} />
              </Field>
              <More columns={2} label="English / 한국어 (để trống = dùng tiếng Việt)" filled={[d.title !== d.titleVi && d.title, d.titleKo, d.details !== d.detailsVi && d.details, d.detailsKo].filter(Boolean).length}>
                <Field label="Tiêu đề (English)">
                  <Input value={d.title} onChange={(e) => update(i, { title: e.target.value })} />
                </Field>
                <Field label="Tiêu đề (한국어)">
                  <Input value={d.titleKo ?? ""} onChange={(e) => update(i, { titleKo: e.target.value })} lang="ko" />
                </Field>
                <Field label="Chi tiết (English)">
                  <Textarea rows={3} value={d.details} onChange={(e) => update(i, { details: e.target.value })} />
                </Field>
                <Field label="Chi tiết (한국어)">
                  <Textarea rows={3} value={d.detailsKo ?? ""} onChange={(e) => update(i, { detailsKo: e.target.value })} lang="ko" />
                </Field>
              </More>
              <div className="lg:col-span-2">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Ảnh của ngày / chặng này</span>
                <UploadField kind="image" compact value={d.image ?? ""} onChange={(path) => update(i, { image: path || null })} label={d.title} library={images} />
              </div>
              <div className="flex items-end justify-end gap-2">
                <Button type="button" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Đưa ngày ${i + 1} lên`}>
                  ↑
                </Button>
                <Button type="button" variant="ghost" disabled={i === days.length - 1} onClick={() => move(i, 1)} aria-label={`Đưa ngày ${i + 1} xuống`}>
                  ↓
                </Button>
                <Button type="button" variant="danger" onClick={() => setDays((x) => x.filter((_, k) => k !== i))}>
                  Xóa ngày
                </Button>
              </div>
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap justify-between gap-3">
          <Button type="button" variant="secondary" onClick={() => setDays((d) => [...d, { title: "", titleVi: "", titleKo: null, details: "", detailsVi: "", detailsKo: null, image: null }])}>
            + Thêm ngày
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Đang lưu…" : "Lưu lịch trình"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
