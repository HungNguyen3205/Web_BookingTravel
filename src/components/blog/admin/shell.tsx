import { Suspense, type ReactNode } from "react";
import { Card, EmptyState } from "@/components/admin/ui";
import { currentSite, type Current } from "@/lib/blog/current";
import type { Perm } from "@/lib/blog/types";
import { SiteSwitch, StudioTabs } from "./site-switch";

const TABS = [
  { href: "/admin/blog", label: "Bài viết", perm: "read" },
  { href: "/admin/blog/templates", label: "Mẫu bài", perm: "read" },
  { href: "/admin/blog/library", label: "Thư viện ảnh", perm: "read" },
  { href: "/admin/blog/site", label: "Thương hiệu", perm: "manage" },
  { href: "/admin/blog/connect", label: "Kết nối website", perm: "manage" },
  { href: "/admin/blog/team", label: "Khách hàng & thành viên", perm: null },
] as const;

type Props = { perm?: Perm | null; children: (c: Current & { current: NonNullable<Current["current"]> }) => ReactNode | Promise<ReactNode> };

/** Frame of every Blog Studio page: which website, which page, and the check that this person may open it. */
export function StudioShell(props: Props) {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/60" aria-label="Đang tải" />}>
      <Frame {...props} />
    </Suspense>
  );
}

async function Frame({ perm = "read", children }: Props) {
  const c = await currentSite();
  const { current } = c;
  const allowed = perm === null ? c.orgs.length > 0 : current?.perms.has(perm);
  const tabs = TABS.filter((t) => (t.perm === null ? c.orgs.length > 0 : current?.perms.has(t.perm))).map(({ href, label }) => ({ href, label }));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Blog Studio</h1>
          {current && (
            <p className="mt-1 text-sm text-muted">
              {current.organization} · {current.roleLabel}
            </p>
          )}
        </div>
        {current && <SiteSwitch current={current.site.id} sites={c.list.map((a) => ({ id: a.site.id, name: a.site.name, organization: a.organization }))} />}
      </div>
      <StudioTabs tabs={tabs} />
      {!allowed ? (
        <Card>
          <EmptyState>{c.list.length ? "Bạn không có quyền mở mục này trên website đang chọn." : "Tài khoản của bạn chưa được giao website nào. Hãy nhờ quản trị khách hàng cấp quyền."}</EmptyState>
        </Card>
      ) : perm === null || current ? (
        await children(c as Current & { current: NonNullable<Current["current"]> })
      ) : null}
    </>
  );
}
