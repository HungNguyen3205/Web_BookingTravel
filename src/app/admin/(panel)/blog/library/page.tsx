import type { Metadata } from "next";
import Link from "next/link";
import { Button, Input } from "@/components/admin/ui";
import { PhotoLibrary } from "@/components/blog/admin/library";
import { StudioShell } from "@/components/blog/admin/shell";
import { listAssets } from "@/lib/blog/media";

export const metadata: Metadata = { title: "Thư viện ảnh Blog" };
const PER_PAGE = 40;

export default function LibraryPage({ searchParams }: PageProps<"/admin/blog/library">) {
  return (
    <StudioShell>
      {async ({ current }) => {
        const sp = await searchParams;
        const q = typeof sp.q === "string" ? sp.q : "";
        const page = Math.max(1, Number(sp.page) || 1);
        const { items, total } = await listAssets(current, q, page, PER_PAGE);
        const url = (n: number) => `/admin/blog/library?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
        return (
          <>
            <form action="/admin/blog/library" className="mb-4 flex gap-2">
              <Input name="q" type="search" defaultValue={q} placeholder="Tìm theo tên hoặc mô tả" aria-label="Tìm ảnh" className="!w-72 max-w-full" />
              <Button variant="secondary">Tìm</Button>
            </form>
            <PhotoLibrary key={current.site.id} siteId={current.site.id} items={items} canEdit={current.perms.has("media")} />
            {total > PER_PAGE && (
              <p className="mt-5 flex justify-center gap-4 text-sm">
                {page > 1 && <Link className="underline" href={url(page - 1)}>← Trang trước</Link>}
                Trang {page} / {Math.ceil(total / PER_PAGE)}
                {page * PER_PAGE < total && <Link className="underline" href={url(page + 1)}>Trang sau →</Link>}
              </p>
            )}
          </>
        );
      }}
    </StudioShell>
  );
}
