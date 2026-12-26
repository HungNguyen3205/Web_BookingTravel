"use client";

import { startTransition, useActionState, useState } from "react";
import { Alert, Button, Card, Field, Input, LinkButton } from "@/components/admin/ui";
import type { FormResult } from "@/components/admin/entity-form";
import { createFromFacebook } from "./actions";
import { ImportPanel } from "./import-panel";

const WAYS = [
  { key: "manual", label: "✍ Viết thủ công" },
  { key: "facebook", label: "Link Facebook" },
  { key: "file", label: "📎 Gắn file JSON" },
] as const;
type Way = (typeof WAYS)[number]["key"];

/** Admin → Blog: the three separate ways to add posts — write one by hand, paste a Facebook post link, or load a JSON file. */
export function AddPost({ count }: { count: number }) {
  const [way, setWay] = useState<Way>("manual");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Cách thêm bài viết">
        <span className="mr-1 text-xs font-medium uppercase tracking-wider text-muted">Thêm bài viết:</span>
        {WAYS.map((w) => (
          <button
            key={w.key}
            type="button"
            role="tab"
            aria-selected={way === w.key}
            onClick={() => setWay(w.key)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${way === w.key ? "border-night bg-night text-white" : "border-line bg-white text-ink hover:border-gold"}`}
          >
            {w.label}
          </button>
        ))}
      </div>
      {way === "manual" && (
        <Card title="Viết thủ công">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="max-w-2xl text-sm text-muted">
              Tự viết bài bằng 3 thứ tiếng: tiêu đề, tóm tắt, nội dung có tiêu đề mục, danh sách, link, ảnh chèn giữa bài, album nhiều ảnh và ảnh bìa. Cách này tốt nhất cho Google.
            </p>
            <LinkButton href="/admin/blog/old/new">+ Viết bài mới</LinkButton>
          </div>
        </Card>
      )}
      {way === "facebook" && <FacebookForm />}
      {way === "file" && <ImportPanel count={count} />}
    </div>
  );
}

function FacebookForm() {
  const [state, run, pending] = useActionState<FormResult, FormData>(createFromFacebook, {});
  const e = state.errors ?? {};
  return (
    <Card title="Tạo bài từ link Facebook">
      <form
        noValidate
        className="grid gap-4 p-5 lg:grid-cols-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          const data = new FormData(ev.currentTarget);
          startTransition(() => run(data));
        }}
      >
        <div className="flex flex-col gap-4">
          <Field label="Link bài viết Facebook" error={e.fbUrl} hint="Trên Facebook: bấm vào ngày giờ của bài (hoặc ⋯ → Sao chép liên kết) rồi dán vào đây.">
            <Input name="fbUrl" type="url" required placeholder="https://www.facebook.com/…/posts/…" />
          </Field>
          <Field label="Tiêu đề (không bắt buộc)" error={e.title ?? e.titleVi} hint="Để trống = tự đặt theo ngày, ví dụ “Khoảnh khắc cùng khách – 11/12/2026”. Sửa lại sau cũng được.">
            <Input name="title" maxLength={160} placeholder="Gia đình Hàn Quốc dạo phố cổ Hội An" />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="published" defaultChecked className="h-4 w-4 accent-[#0b1e3a]" />
            Đăng ngay lên website (bỏ chọn = lưu nháp)
          </label>
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? "Đang tạo bài…" : "Tạo bài từ link này"}
            </Button>
          </div>
          {state.message && <Alert tone="red">{state.message}</Alert>}
        </div>
        <div className="text-sm text-muted">
          <p>
            Bài Facebook sẽ hiện <b>y nguyên</b> trong một bài blog mới: chữ, ảnh, lượt thích — không cần điền gì thêm.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Bài phải ở chế độ <b>Công khai</b> trên Trang Facebook.</li>
            <li>Google không đọc được chữ trong khung Facebook. Muốn bài lên Google: mở bài vừa tạo, dán thêm chữ vào ô Nội dung và tải ảnh vào Album.</li>
            <li>Muốn đổi tiêu đề, ảnh bìa, thêm tiếng Hàn: bấm vào bài trong danh sách bên dưới.</li>
          </ul>
        </div>
      </form>
    </Card>
  );
}
