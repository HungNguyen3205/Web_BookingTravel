"use client";

import { useState } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Card, Field, Input, More, Select } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { deleteVideo, saveVideo } from "./actions";

export type VideoValues = {
  id?: string;
  src: string | null;
  youtube: string | null;
  facebook: string | null;
  poster: string | null;
  title: string;
  titleVi: string;
  titleKo: string | null;
  place: string | null;
  placeVi: string | null;
  placeKo: string | null;
  serviceId: string | null;
  active: boolean;
  sortOrder: number;
};

export function VideoForm({ values, tours }: { values: VideoValues; tours: { id: string; name: string }[] }) {
  const [src, setSrc] = useState(values.src ?? "");
  const [poster, setPoster] = useState(values.poster ?? "");
  const [title, setTitle] = useState(values.title);
  return (
    <EntityForm action={saveVideo} id={values.id} back="/admin/videos" bare>
      {(e) => (
        <>
          <Card title="Video — tải file lên hoặc dán link">
            <div className="grid gap-6 p-5 lg:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Tải file video lên</span>
                <UploadField kind="video" name="src" value={src} onChange={setSrc} label={title} />
                {e.src && <p className="mt-2 text-xs text-rose-700">{e.src}</p>}
              </div>
              <div className="flex flex-col gap-4">
                <Field label="Hoặc link YouTube / Shorts" error={e.youtube}>
                  <Input name="youtube" defaultValue={values.youtube ?? ""} placeholder="https://youtube.com/shorts/…" readOnly={!!src} />
                </Field>
                <Field label="Hoặc link Facebook (công khai)" error={e.facebook}>
                  <Input name="facebook" defaultValue={values.facebook ?? ""} placeholder="https://www.facebook.com/…" readOnly={!!src} />
                </Field>
                {src && <p className="text-xs text-muted">Đang dùng file đã tải lên. Bấm “Gỡ” ở bên trái nếu muốn dùng link YouTube / Facebook.</p>}
              </div>
            </div>
          </Card>
          <Card>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Chú thích" error={e.titleVi} hint="Không bắt buộc. Để trống = video không có chú thích">
                <Input name="titleVi" defaultValue={values.titleVi} />
              </Field>
              <label className="flex items-center gap-2 self-center text-sm">
                <input type="checkbox" name="active" defaultChecked={values.active} className="h-4 w-4 accent-[#0b1e3a]" />
                Hiển thị trên website
              </label>
              <More
                columns={3}
                label="Ảnh bìa, tiếng Anh / Hàn, địa điểm, tour (không bắt buộc)"
                open={["poster", "title", "titleKo", "place", "placeVi", "placeKo", "serviceId"].some((k) => e[k])}
                filled={[values.poster, values.title !== values.titleVi && values.title, values.titleKo, values.place, values.placeVi, values.placeKo, values.serviceId].filter(Boolean).length}
              >
                <div className="col-span-full">
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Ảnh bìa</span>
                  <UploadField kind="image" name="poster" value={poster} onChange={setPoster} label={title} />
                  <p className="mt-2 text-xs text-muted">Ảnh dọc 9:16 là đẹp nhất. Không có ảnh bìa = khung hình đầu tiên; YouTube tự lấy ảnh của YouTube.</p>
                  {e.poster && <p className="mt-2 text-xs text-rose-700">{e.poster}</p>}
                </div>
                <Field label="Chú thích (English)" error={e.title} hint="Để trống = dùng tiếng Việt">
                  <Input name="title" defaultValue={values.title} onBlur={(ev) => setTitle(ev.target.value)} />
                </Field>
                <Field label="Chú thích (한국어)" error={e.titleKo} hint="Để trống = tiếng Anh">
                  <Input name="titleKo" defaultValue={values.titleKo ?? ""} lang="ko" />
                </Field>
                <Field label="Nút “Đặt tour này” mở tour" error={e.serviceId} hint="Không chọn = danh sách tour">
                  <Select name="serviceId" defaultValue={values.serviceId ?? ""}>
                    <option value="">— Danh sách tour —</option>
                    {tours.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Địa điểm (Tiếng Việt)" error={e.placeVi}>
                  <Input name="placeVi" defaultValue={values.placeVi ?? ""} placeholder="Hội An" />
                </Field>
                <Field label="Địa điểm (English)" error={e.place}>
                  <Input name="place" defaultValue={values.place ?? ""} placeholder="Hoi An" />
                </Field>
                <Field label="Địa điểm (한국어)" error={e.placeKo}>
                  <Input name="placeKo" defaultValue={values.placeKo ?? ""} placeholder="호이안" lang="ko" />
                </Field>
              </More>
            </div>
          </Card>
        </>
      )}
    </EntityForm>
  );
}

export function DeleteVideo({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deleteVideo} id={id} what={`video “${name}”`} />;
}
