"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

export function SiteSwitch({ current, sites }: { current: string; sites: { id: string; name: string; organization: string }[] }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  if (sites.length < 2) return <p className="text-sm text-muted">Website: <b className="text-ink">{sites[0]?.name}</b></p>;
  const groups = [...new Set(sites.map((s) => s.organization))];
  return (
    <label className="flex items-center gap-3 text-sm font-medium text-ink">
      Website đang làm việc
      <select
        className="min-h-11 rounded-xl border border-line bg-white px-3 text-base"
        value={current}
        disabled={pending}
        onChange={(e) => {
          document.cookie = `dn_blog_site=${encodeURIComponent(e.target.value)}; path=/; max-age=31536000; samesite=lax`;
          start(() => {
            router.push(path); // page numbers and filters belong to the other website
            router.refresh();
          });
        }}
      >
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {sites
              .filter((s) => s.organization === g)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function StudioTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Blog Studio" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-[15px] font-medium ${path === t.href ? "border-gold text-ink" : "border-transparent text-muted hover:text-ink"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
