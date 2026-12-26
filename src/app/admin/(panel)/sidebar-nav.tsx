"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { logout } from "../login/actions";
import { RequestPulse } from "./request-pulse";

export type NavItem = { href: string; label: string; icon: keyof typeof icons; group?: "more"; children?: { href: string; label: string }[] };

const icons = {
  home: "M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10",
  ticket: "M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4V8Zm10-2v12",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 10a6 6 0 0 1 12 0m1-10a3 3 0 1 0 0-6m2 16a5 5 0 0 0-3-4.6",
  wallet: "M3 7h16a2 2 0 0 1 2 2v9H5a2 2 0 0 1-2-2V7Zm0 0 12-4 2 4m-1 7h2",
  tag: "M3 12V4h8l10 10-8 8L3 12Zm5-4h.01",
  bus: "M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11M5 17h14M5 17v2m14-2v2M5 11h14M8 14h.01M16 14h.01",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  file: "M6 3h9l4 4v14H6V3Zm9 0v4h4M9 12h7M9 16h5",
  image: "M4 5h16v14H4V5Zm0 11 5-5 4 4 3-3 4 4M15.5 9.5h.01",
  film: "M4 5h16v14H4V5Zm4 0v14m8-14v14M4 9.5h4m8 0h4M4 14.5h4m8 0h4",
  pen: "M4 20h4L19 9l-4-4L4 16v4Zm9.5-13.5 4 4",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1c.6.5 1.3.9 2 1.2l.4 2.6h5l.4-2.6c.7-.3 1.4-.7 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  shield: "M12 3 4 6v6c0 4.5 3.4 8.4 8 9 4.6-.6 8-4.5 8-9V6l-8-3Z",
} as const;

/** Folded menu: remembered in this browser for the whole admin. Blog Studio always starts folded, to leave room for writing. */
const KEY = "dn_menu_folded";
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
const remembered = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** Night-sky sidebar: the main sections are stops along a dashed route; extras sit below. */
export function SidebarNav({ items, user, newRequests }: { items: NavItem[]; user: { name: string; role: string }; newRequests?: number }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [open, setOpen] = useState(false);
  const inBlog = pathname.startsWith("/admin/blog");
  const [openInBlog, setOpenInBlog] = useState(false);
  // leaving Blog Studio forgets that its menu was opened: the next visit starts folded again
  const [wasInBlog, setWasInBlog] = useState(inBlog);
  if (wasInBlog !== inBlog) {
    setWasInBlog(inBlog);
    setOpenInBlog(false);
  }
  const saved = useSyncExternalStore(subscribe, remembered, () => false);
  const folded = inBlog ? !openInBlog : saved;
  const fold = () => {
    if (inBlog) return setOpenInBlog(folded);
    try {
      localStorage.setItem(KEY, folded ? "0" : "1");
    } catch {}
    listeners.forEach((f) => f());
  };
  /** words that make way for the icons on a computer; phones always show the full menu */
  const word = folded ? "lg:hidden" : "";
  // unhandled guest requests (status "new"); kept live by <RequestPulse>. undefined = role can't see bookings
  const [fresh, setFresh] = useState(newRequests ?? 0);
  const watch = newRequests !== undefined;
  // a server refresh (e.g. after a status change) brings a new count — adopt it
  const [prevProp, setPrevProp] = useState(newRequests);
  if (prevProp !== newRequests) {
    setPrevProp(newRequests);
    setFresh(newRequests ?? 0);
  }
  /** a sub-item ("/admin/services?cat=day") matches its path and its query; "/admin/join-tours" its path */
  const subActive = (href: string) => {
    const [path, query] = href.split("?");
    if (!pathname.startsWith(path)) return false;
    if (!query) return true;
    const want = new URLSearchParams(query);
    return [...want].every(([k, v]) => search.get(k) === v);
  };
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  /** the parent is lit only on its own list (no sub-item chosen); with a sub-item open, the sub-item is lit */
  const itemActive = (item: NavItem) => {
    const sub = item.children?.some((c) => subActive(c.href));
    return sub ? false : active(item.href) && !(item.children && search.get("cat"));
  };
  const main = items.filter((i) => !i.group);
  const more = items.filter((i) => i.group === "more");

  const link = (item: NavItem, route: boolean) => (
    <div key={item.href} className="flex flex-col">
    <Link
      href={item.href}
      onClick={() => setOpen(false)}
      aria-current={itemActive(item) || (folded && active(item.href)) ? "page" : undefined}
      aria-label={item.label}
      title={folded ? item.label : undefined}
      className={`adm-stop flex ${folded ? "lg:justify-center lg:px-0" : ""} items-center gap-3 rounded-2xl px-3 py-2 text-[15px] transition-colors ${
        itemActive(item) || (folded && active(item.href)) ? "bg-white/10 font-medium text-gold-light" : "text-white/75 hover:bg-white/5 hover:text-white"
      }`}
    >
      <span className={route ? "adm-dot" : "grid w-[30px] place-items-center"}>
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icons[item.icon]} />
        </svg>
      </span>
      <span className={word}>{item.label}</span>
      {watch && item.href === "/admin/bookings" && fresh > 0 && (
        <span className={`adm-badge ml-auto ${folded ? "lg:absolute lg:right-0.5 lg:top-0" : ""}`} aria-label={`${fresh} yêu cầu mới`}>
          {fresh > 99 ? "99+" : fresh}
        </span>
      )}
    </Link>
    {item.children && (
      <ul className={`adm-sub mb-1 ml-[54px] mt-0.5 flex flex-col gap-0.5 border-l border-white/10 pl-3 ${word}`}>
        {item.children.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              onClick={() => setOpen(false)}
              aria-current={subActive(c.href) ? "page" : undefined}
              className={`block rounded-xl px-3 py-1.5 text-[14px] transition-colors ${
                subActive(c.href) ? "bg-white/10 font-medium text-gold-light" : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    )}
    </div>
  );

  return (
    // on phones the frame is not there ("contents"), so the bar keeps sticking to the top of the page
    <div className={`adm-frame contents lg:sticky lg:top-0 lg:z-[33] lg:block lg:h-screen lg:shrink-0 ${folded ? "lg:w-[76px]" : "lg:w-72"}`}>
    <button type="button" className="adm-fold hidden lg:grid" aria-expanded={!folded} aria-controls="admin-nav" aria-label={folded ? "Mở rộng menu" : "Thu nhỏ menu"} title={folded ? "Mở rộng menu" : "Thu nhỏ menu"} onClick={fold}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={folded ? "m10 6 6 6-6 6" : "m14 6-6 6 6 6"} />
      </svg>
    </button>
    <aside className="adm-side sticky top-0 z-30 text-white lg:static lg:flex lg:h-screen lg:w-full lg:flex-col">
      <span className={`adm-lantern ${word}`} style={{ right: 34, top: 26 }} aria-hidden="true" />
      <span className={`adm-lantern ${word}`} style={{ right: 70, top: 58, transform: "scale(.7)", animationDelay: "-3s" }} aria-hidden="true" />
      <div className={`flex items-center justify-between px-6 py-5 lg:py-7 ${folded ? "lg:justify-center lg:px-0" : ""}`}>
        {folded && (
          <Link href="/admin" title="Da Nang Private Driver-Guide" aria-label="Trang tổng quan" className="hidden h-11 w-11 place-items-center rounded-2xl border border-gold/50 bg-white/5 text-lg font-semibold text-gold-light lg:grid">
            DN
          </Link>
        )}
        <Link href="/admin" className={`text-xl font-semibold leading-none tracking-wide ${word}`} onClick={() => setOpen(false)}>
          Da Nang <span className="text-gold-light">Private Driver-Guide</span>
          <small className="mt-2 block text-[10px] font-normal uppercase tracking-[0.32em] text-white/50">Quản lý tour</small>
        </Link>
        <button
          type="button"
          className="relative z-10 rounded-lg p-2 text-white/80 hover:bg-white/10 lg:hidden"
          aria-label="Mở menu"
          aria-expanded={open}
          aria-controls="admin-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
          {watch && fresh > 0 && !open && <span className="adm-badge absolute -right-1 -top-1">{fresh > 99 ? "99+" : fresh}</span>}
        </button>
      </div>

      <div id="admin-nav" className={`${open ? "block" : "hidden"} relative z-10 border-t border-white/10 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:border-0`}>
        <nav className="flex flex-col px-3 py-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {main.length > 0 && (
            <>
              <p className={`px-3 pb-2 text-[10px] uppercase tracking-[0.3em] text-white/40 ${word}`}>Hành trình</p>
              <div className={`${folded ? "" : "adm-route"} flex flex-col gap-1`}>{main.map((i) => link(i, true))}</div>
            </>
          )}
          {more.length > 0 && (
            <>
              <p className={`mt-6 px-3 pb-2 text-[10px] uppercase tracking-[0.3em] text-white/40 ${word}`}>Khác</p>
              {folded && <hr className="mx-3 my-3 hidden border-white/10 lg:block" />}
              <div className="flex flex-col gap-0.5">{more.map((i) => link(i, false))}</div>
            </>
          )}
        </nav>
        <div className={`border-t border-white/10 px-6 py-4 ${folded ? "lg:grid lg:justify-center lg:px-0" : ""}`}>
          <Link href="/admin/account" title={folded ? `${user.name} · Tài khoản` : undefined} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg hover:text-gold-light">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold font-semibold text-night">{user.name.slice(0, 1).toUpperCase()}</span>
            <span className={`min-w-0 ${word}`}>
              <span className="block truncate text-sm font-medium">{user.name}</span>
              <span className="block text-xs text-white/50">{user.role} · Tài khoản</span>
            </span>
          </Link>
          <div className={`mt-3 flex items-center gap-4 text-xs ${word}`}>
            <Link href="/" className="text-white/60 hover:text-gold-light">
              Xem website ↗
            </Link>
            <form action={logout}>
              <button type="submit" className="text-white/60 hover:text-gold-light">
                Đăng xuất
              </button>
            </form>
          </div>
        </div>
      </div>
      {watch && <RequestPulse onCount={setFresh} />}
    </aside>
    </div>
  );
}
