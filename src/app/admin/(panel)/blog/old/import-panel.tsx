"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, Input } from "@/components/admin/ui";

/** Admin → Blog: load many posts from one JSON file, or download every post as JSON (backup, or to see the format). */
export function ImportPanel({ count }: { count: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; problems?: string[] } | null>(null);
  return (
    <Card title="Nhập / xuất nhiều bài bằng file JSON">
      <div className="grid gap-5 p-5 lg:grid-cols-2">
        <div className="text-sm text-muted">
          <p>
            Soạn sẵn nhiều bài trong một file <b>.json</b> rồi nhập một lần. Mỗi bài cần <code>title</code>, <code>titleVi</code>, <code>body</code>, <code>bodyVi</code>; tiếng Hàn (<code>titleKo</code>, <code>bodyKo</code>), tóm tắt,
            ảnh bìa và <code>slug</code> là tùy chọn.
          </p>
          <p className="mt-2">Bài có slug đã tồn tại sẽ được bỏ qua, trừ khi chọn “Ghi đè”.</p>
          {count > 0 && (
            <a href="/api/admin/posts" download className="mt-3 inline-block font-medium text-ink underline">
              ⬇ Tải {count} bài hiện có (JSON)
            </a>
          )}
        </div>
        <form
          className="flex flex-col gap-2"
          onSubmit={async (ev) => {
            ev.preventDefault();
            const form = ev.currentTarget;
            setBusy(true);
            setMsg(null);
            try {
              const res = await fetch("/api/admin/posts", { method: "POST", body: new FormData(form) });
              const json = await res.json().catch(() => ({ error: "Lỗi máy chủ." }));
              if (!res.ok) {
                setMsg({ ok: false, text: json.error ?? "Không nhập được.", problems: json.problems });
                return;
              }
              setMsg({ ok: true, text: `Đã thêm ${json.added} bài${json.updated ? `, cập nhật ${json.updated} bài` : ""}${json.skipped ? `, bỏ qua ${json.skipped} bài đã có` : ""}.` });
              form.reset();
              router.refresh();
            } catch {
              setMsg({ ok: false, text: "Không kết nối được máy chủ." });
            } finally {
              setBusy(false);
            }
          }}
        >
          <Input name="file" type="file" accept=".json,application/json" required />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="publish" className="h-4 w-4 accent-[#0b1e3a]" />
            Đăng ngay lên website (bỏ chọn = nhập thành bản nháp)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="overwrite" className="h-4 w-4 accent-[#0b1e3a]" />
            Ghi đè bài đã có cùng slug
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Đang nhập…" : "Nhập file JSON"}
          </Button>
          {msg && (
            <Alert tone={msg.ok ? "green" : "red"}>
              {msg.text}
              {msg.problems && (
                <ul className="mt-2 list-disc pl-5 text-xs">
                  {msg.problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </Alert>
          )}
        </form>
      </div>
    </Card>
  );
}
