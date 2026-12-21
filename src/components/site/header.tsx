"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { BRAND, LOCALE_COOKIE, localeNames, locales, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { SERVICE_SLUGS, serviceNav } from "@/lib/service-nav";
import { joinLabel, nightsLabel } from "@/lib/tour-categories";

type Item = { to: string; label: string; note?: string };

/** Remember the chosen language for the next visit. */
function pickLocale(l: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Site header: a solid ivory bar (a div with role=banner, so the legacy `header{}` rules never apply).
 * Desktop: brand · four links (two of them small menus) · language menu · "Plan my tour".
 * Below 1180px: brand · language menu · burger, which opens a scrollable panel with the CTA on top.
 */
export function Header({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const burger = useRef<HTMLButtonElement>(null);
  if (pathname !== lastPath) {
    // close the mobile menu after navigating
    setLastPath(pathname);
    setOpen(false);
  }

  // Scrolling down tucks the bar away; scrolling up, pausing for a moment, or reaching the top brings it back.
  // Over a full-screen section marked data-immersive (the destination scroll story) the bar stays tucked.
  useEffect(() => {
    let lastY = window.scrollY;
    let idle = 0;
    const immersive = () =>
      [...document.querySelectorAll<HTMLElement>("[data-immersive]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 1 && r.bottom >= window.innerHeight * 0.6;
      });
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      window.clearTimeout(idle);
      if (immersive()) {
        setTucked(true);
        lastY = y;
        return;
      }
      // Over a hero marked data-reveal-header the bar is hidden at the very top (CSS) and shows as soon as the
      // guest scrolls; it is not tucked again until the hero has scrolled away.
      const hero = document.querySelector<HTMLElement>("[data-reveal-header]");
      if (hero && hero.getBoundingClientRect().bottom > 0) {
        setTucked(false);
        lastY = y;
        return;
      }
      if (y < 140) setTucked(false);
      else if (y > lastY + 4) setTucked(true);
      else if (y < lastY - 4) setTucked(false);
      lastY = y;
      idle = window.setTimeout(() => setTucked(false), 900);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(idle);
    };
  }, []);

  // The open panel scrolls on its own; the page behind it stays put.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    const wide = window.matchMedia("(min-width: 1180px)");
    const onWide = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = prev;
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  const closePanel = useCallback(() => {
    setOpen(false);
    burger.current?.focus();
  }, []);

  const home = href(locale, "home");
  const tours = href(locale, "tours");
  const consult = href(locale, "consult");
  const gallery = href(locale, "gallery");
  const videos = href(locale, "videos");
  const blog = href(locale, "blog");
  const about = href(locale, "about");
  const team = href(locale, "team");
  const destinations = href(locale, "destinations");

  // Services menu: one page each (lib/service-pages), plus the overview page.
  const services: Item[] = SERVICE_SLUGS.map((slug) => ({
    to: href(locale, "services", `/${slug}`),
    label: serviceNav[slug].name[locale],
    note: serviceNav[slug].short[locale],
  }));
  const allServices: Item = { to: href(locale, "services"), label: t("All services", "Xem tất cả dịch vụ", "전체 서비스 보기") };
  // Tours menu: the join-in daily tours (tour ghép), then by length, like the /tours chips (?cat=join|day, ?days=N).
  const tourItems: Item[] = [
    { to: href(locale, "joinTours"), label: joinLabel[locale], note: t("Daily departures, from 1 guest", "Khởi hành hằng ngày, chỉ từ 1 khách", "매일 출발, 1인부터") },
    { to: `${tours}?cat=day`, label: t("Day tours", "Tour trong ngày", "데이 투어"), note: t("Ba Na, Hue, Hoi An, My Son…", "Bà Nà, Huế, Hội An, Mỹ Sơn…", "바나힐, 후에, 호이안, 미선…") },
    ...[2, 3, 4, 5, 6].map((d) => ({
      to: `${tours}?days=${d}`,
      label: t(`${d}-day tours · ${nightsLabel(d).en}`, `Tour ${d} ngày ${d - 1} đêm`, `${nightsLabel(d).ko} 투어`),
    })),
  ];
  const allTours: Item = { to: tours, label: t("All tours", "Xem tất cả tour", "전체 투어 보기") };
  const library: Item[] = [
    { to: gallery, label: t("Photos", "Hình ảnh", "사진") },
    { to: videos, label: t("Videos", "Video", "영상") },
  ];

  const labels = {
    tours: t("Tours", "Tour", "투어"),
    destinations: t("Destinations", "Điểm đến", "여행지"),
    services: t("Services", "Dịch vụ", "서비스"),
    about: t("About us", "Về chúng tôi", "회사 소개"),
    library: t("Gallery", "Thư viện", "갤러리"),
    blog: t("Blog", "Blog", "블로그"),
    cta: t("Plan my tour", "Thiết kế tour", "맞춤 투어"),
  };
  const aboutItems: Item[] = [
    { to: team, label: t("Our team", "Đội ngũ", "우리 팀"), note: t("Professional driver-guides", "Tài xế kiêm HDV chuyên nghiệp", "전문 드라이버 가이드") },
    { to: about, label: t("Mr. Lam", "Anh Lâm", "람 팀장"), note: t("Your local travel partner", "Người đồng hành địa phương", "현지 여행 파트너") },
  ];
  const toursActive = pathname.startsWith(tours);
  const libraryActive = pathname === gallery || pathname === videos;
  const servicesActive = pathname.startsWith(href(locale, "services"));

  // Same page in another language: swap the first path segment.
  const rest = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");

  return (
    <div role="banner" id="top" className={`dnh${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}${tucked && !open ? " is-tucked" : ""}`}>
      <div className="dnh-bar">
        <Link className="dnh-brand" href={home} aria-label={BRAND}>
          <span className="dnh-logo">
            <Image src="/images/logo-mark.webp" alt="" width={480} height={291} sizes="96px" loading="eager" />
          </span>
          <span className="dnh-name" aria-hidden="true" translate="no">
            <span className="dnh-title">
              <span>Da Nang Private</span> <span>Driver-Guide</span>
            </span>
            <small>PREMIUM &amp; TAILOR-MADE</small>
          </span>
        </Link>

        <nav className="dnh-nav" aria-label={t("Main", "Điều hướng chính", "주요 메뉴")}>
          <Menu label={labels.tours} active={toursActive}>
            {tourItems.map((s) => (
              <MenuLink key={s.to} item={s} />
            ))}
            <MenuLink item={allTours} more />
          </Menu>
          <Menu label={labels.services} wide active={servicesActive}>
            {services.map((s) => (
              <MenuLink key={s.label} item={s} />
            ))}
            <MenuLink item={allServices} more />
          </Menu>
          <Link className="dnh-link" href={destinations} aria-current={pathname.startsWith(destinations) ? "page" : undefined}>
            {labels.destinations}
          </Link>
          <Menu label={labels.about} active={pathname === about || pathname === team}>
            {aboutItems.map((s) => (
              <MenuLink key={s.to} item={s} current={pathname === s.to} />
            ))}
          </Menu>
          <Menu label={labels.library} active={libraryActive}>
            {library.map((s) => (
              <MenuLink key={s.label} item={s} current={pathname === s.to} />
            ))}
          </Menu>
          <Link className="dnh-link" href={blog} aria-current={pathname.startsWith(blog) ? "page" : undefined}>
            {labels.blog}
          </Link>
        </nav>

        <div className="dnh-actions">
          <Menu
            label={locale.toUpperCase()}
            ariaLabel={`${locale.toUpperCase()} · ${t("Language", "Ngôn ngữ", "언어")}`}
            className="dnh-lang"
            align="end"
          >
            {locales.map((l) => (
              <Link
                key={l}
                role="menuitem"
                className="dnh-mi dnh-lang-item"
                href={`/${l}${rest}`}
                hrefLang={l}
                aria-current={l === locale ? "true" : undefined}
                onClick={() => pickLocale(l)}
              >
                <b>{l.toUpperCase()}</b> <span>{localeNames[l]}</span>
              </Link>
            ))}
          </Menu>
          <Link className="dnh-cta" href={consult}>
            {labels.cta} <span aria-hidden="true">↗</span>
          </Link>
          <button
            ref={burger}
            type="button"
            className="dnh-burger"
            aria-label={open ? t("Close menu", "Đóng menu", "메뉴 닫기") : t("Open menu", "Mở menu", "메뉴 열기")}
            aria-expanded={open}
            aria-controls="dnh-panel"
            onClick={() => setOpen((v) => !v)}
          >
            <i />
            <i />
            <i />
          </button>
        </div>
      </div>

      {/* Compact screens: the whole menu, CTA first. Escape closes it and puts focus back on the burger. */}
      <div
        id="dnh-panel"
        className="dnh-panel"
        hidden={!open}
        onKeyDown={(e) => e.key === "Escape" && closePanel()}
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
      >
        <nav className="dnh-panel-inner" aria-label={t("Menu", "Menu", "메뉴")}>
          <Link className="dnh-cta dnh-panel-cta" href={consult}>
            {labels.cta} <span aria-hidden="true">↗</span>
          </Link>
          <div className="dnh-pgroup">
            <span className="dnh-phead">{labels.tours}</span>
            {[...tourItems, allTours].map((s) => (
              <Link key={s.to} className="dnh-psub" href={s.to}>
                {s.label}
                {s.note && <small>{s.note}</small>}
              </Link>
            ))}
          </div>
          <div className="dnh-pgroup">
            <span className="dnh-phead">{labels.services}</span>
            {[...services, allServices].map((s) => (
              <Link key={s.label} className="dnh-psub" href={s.to}>
                {s.label}
                {s.note && <small>{s.note}</small>}
              </Link>
            ))}
          </div>
          <Link className="dnh-plink" href={destinations}>
            {labels.destinations}
          </Link>
          <div className="dnh-pgroup">
            <span className="dnh-phead">{labels.about}</span>
            {aboutItems.map((s) => (
              <Link key={s.to} className="dnh-psub" href={s.to} aria-current={pathname === s.to ? "page" : undefined}>
                {s.label}
                {s.note && <small>{s.note}</small>}
              </Link>
            ))}
          </div>
          <div className="dnh-pgroup">
            <span className="dnh-phead">{labels.library}</span>
            {library.map((s) => (
              <Link key={s.label} className="dnh-psub" href={s.to} aria-current={pathname === s.to ? "page" : undefined}>
                {s.label}
              </Link>
            ))}
          </div>
          <Link className="dnh-plink" href={blog}>
            {labels.blog}
          </Link>
        </nav>
      </div>
    </div>
  );
}

function MenuLink({ item, current, more }: { item: Item; current?: boolean; more?: boolean }) {
  return (
    <Link role="menuitem" className={`dnh-mi${more ? " is-more" : ""}`} href={item.to} aria-current={current ? "page" : undefined}>
      <span>{item.label}</span>
      {item.note && <small>{item.note}</small>}
    </Link>
  );
}

/**
 * A small disclosure menu: click, tap, Enter or Space toggles it (a real <button>), arrow keys move between items,
 * Escape closes it and returns focus to the button, and it closes when focus or a click goes elsewhere.
 */
function Menu({
  label,
  ariaLabel,
  children,
  active,
  wide,
  className = "",
  align = "start",
}: {
  label: string;
  ariaLabel?: string;
  children: ReactNode;
  active?: boolean;
  wide?: boolean;
  className?: string;
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const items = () => [...(root.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];

  return (
    <div
      ref={root}
      className={`dnh-menu ${className}${open ? " is-open" : ""}`}
      onBlur={(e) => !root.current?.contains(e.relatedTarget as Node) && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          button.current?.focus();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const list = items();
          if (!open) {
            setOpen(true);
            requestAnimationFrame(() => items()[e.key === "ArrowDown" ? 0 : items().length - 1]?.focus());
            return;
          }
          const i = list.indexOf(document.activeElement as HTMLElement);
          const next = e.key === "ArrowDown" ? (i + 1) % list.length : (i <= 0 ? list.length : i) - 1;
          list[next]?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className={`dnh-link dnh-trigger${active ? " is-active" : ""}`}
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="true"
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <svg className="dnh-caret" viewBox="0 0 10 6" aria-hidden="true" focusable="false">
          <path d="M1 1l4 4 4-4" />
        </svg>
      </button>
      <div
        id={id}
        role="menu"
        className={`dnh-pop${wide ? " is-wide" : ""}${align === "end" ? " is-end" : ""}`}
        hidden={!open}
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
      >
        {children}
      </div>
    </div>
  );
}
