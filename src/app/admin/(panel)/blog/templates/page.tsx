import type { Metadata } from "next";
import { Card } from "@/components/admin/ui";
import { DeleteTemplate } from "@/components/blog/admin/settings";
import { StudioShell } from "@/components/blog/admin/shell";
import { Outline } from "@/components/blog/editor/outline";
import "@/components/blog/studio.css";
import { templatesOf } from "@/lib/blog/studio-api";

export const metadata: Metadata = { title: "Mẫu bài" };

export default function TemplatesPage() {
  return (
    <StudioShell>
      {async ({ current }) => (
        <>
          <p className="mb-4 text-sm text-muted">Dùng mẫu khi đang viết bài: nút “Mẫu” trên thanh công cụ. Muốn có mẫu riêng: mở một bài, bấm ⋯ rồi “Lưu thành mẫu”.</p>
          <div className="grid items-start gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {(await templatesOf(current.site.id)).map((t) => (
              <Card key={t.id} title={t.builtin ? "Mẫu có sẵn" : "Mẫu của website"}>
                <div className="grid gap-3 p-5">
                  <h2 className="text-lg font-semibold">{t.name}</h2>
                  {t.description && <p className="text-sm text-muted">{t.description}</p>}
                  <div className="[&_.bs-outline]:max-h-96">
                    <Outline doc={t.contentJson} />
                  </div>
                  {!t.builtin && current.perms.has("publish") && <DeleteTemplate siteId={current.site.id} id={t.id} name={t.name} />}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </StudioShell>
  );
}
