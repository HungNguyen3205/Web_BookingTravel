"use client";

import { imgPath } from "@/lib/media-url";
import { startTransition, useActionState, useState } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "@/components/admin/ui";
import type { ActionState } from "@/lib/admin/action";
import { deleteService, saveItinerary, saveService } from "./actions";

export type ServiceValues = {
  id?: string;
  type: string;
  name: string;
  nameVi: string;
  duration: string | null;
  durationVi: string | null;
  description: string | null;
  descriptionVi: string | null;
  image: string | null;
  price: number | null;
  active: boolean;
  featured: boolean;
  sortOrder: number;
};

export function ServiceForm({ values, images }: { values: ServiceValues; images: string[] }) {
  const [image, setImage] = useState(values.image ?? "");
  return (
    <EntityForm action={saveService} id={values.id} back="/admin/services" bare>
      {(e) => (
        <>
          <Card title="Thông tin chung">
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
              {!values.id && (
                <Field label="Mã dịch vụ (slug)" error={e.slug} hint="Ví dụ: my-son-sunrise — không đổi được sau khi tạo" className="sm:col-span-2">
                  <Input name="slug" required placeholder="my-son-sunrise" />
                </Field>
              )}
              <Field label="Loại" error={e.type}>
                <Select name="type" defaultValue={values.type}>
                  <option value="tour">Tour</option>
                  <option value="transfer">Xe / đưa đón</option>
                </Select>
              </Field>
              <Field label="Giá niêm yết (VND)" error={e.price} hint="Để trống = “Báo giá theo yêu cầu”">
                <Input name="price" type="number" min={0} step={1000} inputMode="numeric" defaultValue={values.price ?? ""} />
              </Field>
              <Field label="Thứ tự hiển thị" error={e.sortOrder}>
                <Input name="sortOrder" type="number" min={0} defaultValue={values.sortOrder} />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <input type="checkbox" name="active" defaultChecked={values.active} className="h-4 w-4 accent-[#0b1e3a]" />
                Hiển thị trên website
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="featured" defaultChecked={values.featured} className="h-4 w-4 accent-[#0b1e3a]" />
                Hiển thị trong Best selling Tour (chỉ áp dụng cho tour)
              </label>
            </div>
          </Card>
          <Card title="Nội dung song ngữ">
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Tên (EN)" error={e.name}>
                <Input name="name" defaultValue={values.name} required />
              </Field>
              <Field label="Tên (VI)" error={e.nameVi}>
                <Input name="nameVi" defaultValue={values.nameVi} required />
              </Field>
              <Field label="Thời lượng (EN)" error={e.duration}>
                <Input name="duration" defaultValue={values.duration ?? ""} placeholder="1 day" />
              </Field>
              <Field label="Thời lượng (VI)" error={e.durationVi}>
                <Input name="durationVi" defaultValue={values.durationVi ?? ""} placeholder="1 ngày" />
              </Field>
              <Field label="Mô tả ngắn (EN)" error={e.description}>
                <Textarea name="description" rows={2} defaultValue={values.description ?? ""} />
              </Field>
              <Field label="Mô tả ngắn (VI)" error={e.descriptionVi}>
                <Textarea name="descriptionVi" rows={2} defaultValue={values.descriptionVi ?? ""} />
              </Field>
            </div>
          </Card>
          <Card title="Ảnh">
            <div className="flex flex-wrap items-center gap-5 p-5">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- small admin preview of a local file
                <img src={imgPath(image)} alt="" className="h-28 w-28 rounded-2xl border border-line object-cover" />
              ) : (
                <div className="grid h-28 w-28 place-items-center rounded-2xl border border-dashed border-line text-xs text-muted">Chưa có ảnh</div>
              )}
              <Field label="Tệp ảnh trong /public/images" error={e.image} className="min-w-60 flex-1">
                <Select name="image" value={image} onChange={(ev) => setImage(ev.target.value)}>
                  <option value="">— Không có —</option>
                  {image && !images.includes(image) && <option value={image}>Ảnh đã lưu trong cơ sở dữ liệu</option>}
                  {images.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>
              </Field>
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

type Day = { title: string; titleVi: string; details: string; detailsVi: string; image: string | null };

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
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tiêu đề (EN)">
                <Input value={d.title} onChange={(e) => update(i, { title: e.target.value })} />
              </Field>
              <Field label="Tiêu đề (VI)">
                <Input value={d.titleVi} onChange={(e) => update(i, { titleVi: e.target.value })} />
              </Field>
              <Field label="Chi tiết (EN)">
                <Textarea rows={2} value={d.details} onChange={(e) => update(i, { details: e.target.value })} />
              </Field>
              <Field label="Chi tiết (VI)">
                <Textarea rows={2} value={d.detailsVi} onChange={(e) => update(i, { detailsVi: e.target.value })} />
              </Field>
              <Field label="Ảnh">
                <Select value={d.image ?? ""} onChange={(e) => update(i, { image: e.target.value || null })}>
                  <option value="">— Mặc định —</option>
                  {images.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>
              </Field>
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
          <Button type="button" variant="secondary" onClick={() => setDays((d) => [...d, { title: "", titleVi: "", details: "", detailsVi: "", image: null }])}>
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
