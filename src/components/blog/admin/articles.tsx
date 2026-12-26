"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Alert, Button } from "@/components/admin/ui";
import { call, messageOf } from "../client";

/** "Viết bài mới": one press, straight into the editor on a blank page. Layouts are chosen there, with the "Mẫu" button. */
export function NewArticle({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  // pending until the editor is on screen; a plain state would still say "opening" when the person comes back to this page
  const [busy, start] = useTransition();
  const create = () =>
    start(async () => {
      setError("");
      try {
        const { id } = await call<{ id: string }>("POST", `sites/${siteId}/articles`, {});
        start(() => router.push(`/admin/blog/edit/${id}`));
      } catch (e) {
        start(() => setError(messageOf(e)));
      }
    });
  return (
    <div className="grid justify-items-end gap-2">
      <Button type="button" className="text-base" disabled={busy} onClick={create}>
        {busy ? "Đang mở trang viết…" : "+ Viết bài mới"}
      </Button>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
