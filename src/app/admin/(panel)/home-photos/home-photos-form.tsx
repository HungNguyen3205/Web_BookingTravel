"use client";

import { useState } from "react";
import { EntityForm } from "@/components/admin/entity-form";
import { Card } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { saveHomePhotos } from "./actions";

/** Same order as site_settings.about_photos; shapes as in .gd-about-collage (gd.css). */
const FRAMES = [
  { name: "Khung 1: ảnh dọc bên trái", hint: "Nên dùng ảnh dọc.", shape: "row-span-2" },
  { name: "Khung 2: ảnh nhỏ phía trên", hint: "Nên dùng ảnh ngang 16:9.", shape: "aspect-video" },
  { name: "Khung 3: ảnh nhỏ phía dưới", hint: "Nên dùng ảnh ngang 16:9.", shape: "aspect-video" },
  { name: "Khung 4: ảnh lớn dưới cùng", hint: "Nên dùng ảnh ngang 16:9, hợp với ảnh đoàn đông người.", shape: "col-span-2 aspect-video" },
];

export function HomePhotosForm({ initial }: { initial: string[] }) {
  const [paths, setPaths] = useState(() => FRAMES.map((_, i) => initial[i] ?? ""));
  const [current, setCurrent] = useState(0);
  const frame = FRAMES[current];

  return (
    <EntityForm action={saveHomePhotos} submitLabel="Lưu ảnh trang chủ" bare>
      {() => (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {paths.map((p, i) => (
            <input key={i} type="hidden" name={`photo${i}`} value={p} />
          ))}
          <Card title="Bấm vào ảnh muốn đổi">
            <div className="grid grid-cols-[minmax(0,44fr)_minmax(0,56fr)] gap-2.5 p-5">
              {FRAMES.map((f, i) => (
                <button
                  key={f.name}
                  type="button"
                  aria-label={f.name}
                  aria-pressed={i === current}
                  onClick={() => setCurrent(i)}
                  className={`relative min-h-20 overflow-hidden rounded-2xl bg-ivory ${f.shape} ${i === current ? "outline-4 outline-offset-2 outline-gold" : "border border-line hover:opacity-85"}`}
                >
                  {paths[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin preview of a database photo
                    <img src={paths[i]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-sm text-muted">+ Thêm ảnh</span>
                  )}
                  <span className="absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-night text-sm font-semibold text-white">{i + 1}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card title={frame.name}>
            <div className="flex flex-col gap-3 p-5">
              <p className="text-sm text-muted">{frame.hint}</p>
              {/* keyed: a half-typed link or an error belongs to one frame */}
              <UploadField key={current} kind="image" value={paths[current]} onChange={(path) => setPaths((all) => all.map((p, i) => (i === current ? path : p)))} />
            </div>
          </Card>
        </div>
      )}
    </EntityForm>
  );
}
