"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BRAND, LOCALE_COOKIE, localeNames, locales, translator, type Locale } from "@/lib/i18n";
import { href, section, type SectionId } from "@/lib/market";
import { FOCUS_STUDIO_EVENT, OPEN_PLANNER_EVENT } from "@/lib/trip-planner";

export function Header({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    // close the mobile menu after navigating
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links: [SectionId, string][] = [
    ["tours", t("Private tours", "Tour riêng", "프라이빗 투어")],
    ["services", t("Services", "Dịch vụ", "서비스")],
    ["fleet", t("Private car", "Thuê xe", "전용 차량")],
    ["about", t("About", "Về chúng tôi", "소개")],
  ];
  const videos = href(locale, "videos");
  // Same page in another language: swap the first path segment.
  const rest = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");

  function openTripPlanner(event: React.MouseEvent) {
    event.preventDefault();
    setOpen(false);
    const studio = document.querySelector("[data-trip-studio]");
    if (studio) {
      window.dispatchEvent(new CustomEvent(FOCUS_STUDIO_EVENT));
      studio.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
      return;
    }
    window.dispatchEvent(new CustomEvent(OPEN_PLANNER_EVENT));
  }

  return (
    <header id="top" className={scrolled || open ? "scrolled" : undefined}>
      <Link className="brand" href={href(locale, "home")} aria-label={BRAND}>
        <span className="brand-mark-wrap">
          <Image className="brand-mark" src="/images/logo.webp" alt="" width={76} height={56} sizes="64px" />
        </span>
        <div className="brand-wordmark">Da Nang <span>Driver-Guide</span>
          <small>PREMIUM &amp; TAILOR-MADE</small>
        </div>
      </Link>
      <nav id="nav" className={open ? "open" : undefined}>
        {links.map(([id, label]) => (
          <Link key={id} href={section(locale, id)} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        <Link href={videos} aria-current={pathname === videos ? "page" : undefined}>
          {t("Videos", "Video", "영상")}
        </Link>
        <Link href={section(locale, "booking")} className="nav-book" onClick={openTripPlanner}>
          {t("Plan my tour", "Thiết kế tour", "맞춤 투어")}
        </Link>
      </nav>
      <div className="header-actions">
        <div className="langs" role="group" aria-label={t("Language", "Ngôn ngữ", "언어")}>
          {locales.map((l) => (
            <Link
              key={l}
              href={`/${l}${rest}`}
              className={`lang${l === locale ? " active" : ""}`}
              aria-current={l === locale ? "true" : undefined}
              aria-label={localeNames[l]}
              title={localeNames[l]}
              hrefLang={l}
              onClick={() => {
                document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
              }}
            >
              {l.toUpperCase()}
            </Link>
          ))}
        </div>
        <Link className="button" href={section(locale, "booking")} onClick={openTripPlanner}>
          {t("Plan my tour", "Thiết kế tour", "맞춤 투어")}
        </Link>
        <button
          type="button"
          className="menu"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen((v) => !v)}
        >
          <i />
          <i />
        </button>
      </div>
    </header>
  );
}
