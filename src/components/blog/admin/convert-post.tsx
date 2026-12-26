"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/admin/ui";
import { call, messageOf } from "../client";

/** Old post → an article in the new editor. The old post stays online until the new article is published. */
export function ConvertPost({ id, hasOtherLanguages }: { id: string; hasOtherLanguages: boolean }) {
  const router = useRouter();
  const [state, setState] = useState("");
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        disabled={state === "…"}
        onClick={async () => {
          const extra = hasOtherLanguages ? "\n\nLưu ý: bài mới viết bằng tiếng Việt. Sau khi xuất bản, bản tiếng Anh/Hàn viết tay của bài cũ không còn hiện; khách nước ngoài sẽ thấy bản dịch tự động." : "";
          if (!confirm(`Tạo bản nháp trong trình soạn thảo mới từ bài này?\nBài đang đăng vẫn giữ nguyên cho tới khi bạn bấm Xuất bản ở bài mới.${extra}`)) return;
          setState("…");
          try {
            router.push(`/admin/blog/edit/${(await call<{ id: string }>("POST", `legacy/${id}`, {})).id}`);
          } catch (e) {
            setState(messageOf(e));
          }
        }}
      >
        {state === "…" ? "Đang chuyển…" : "Mở bằng trình soạn thảo mới"}
      </Button>
      {state && state !== "…" && <span className="text-sm text-rose-700">{state}</span>}
    </>
  );
}
