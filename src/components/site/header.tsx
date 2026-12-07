"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BRAND, LOCALE_COOKIE, localeNames, locales, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";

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

  const home = href(locale, "home");
  const tours = href(locale, "tours");
  const links: [string, string, boolean][] = [
    [tours, t("Private tours", "Tour riêng", "프라이빗 투어"), pathname.startsWith(tours)],
    [`${home}#services`, t("Services", "Dịch vụ", "서비스"), false],
    [`${tours}?cat=transfer`, t("Private car", "Thuê xe", "전용 차량"), false],
    [`${home}#about`, t("About", "Về chúng tôi", "소개"), false],
  ];
  const videos = href(locale, "videos");
  const consult = href(locale, "consult");
  // Same page in another language: swap the first path segment.
  const rest = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");

  const langs = (extra: string) => (
    <div className={`langs ${extra}`} role="group" aria-label={t("Language", "Ngôn ngữ", "언어")}>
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
  );

  return (
    <header id="top" className={scrolled || open ? "scrolled" : undefined} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <Link className="brand" href={home} aria-label={BRAND}>
        <span className="brand-mark-wrap">
          <Image className="brand-mark" src="/images/logo.webp" alt="" width={76} height={56} sizes="64px" />
        </span>
        <div className="brand-wordmark">Da Nang <span>Driver-Guide</span>
          <small>PREMIUM &amp; TAILOR-MADE</small>
        </div>
      </Link>
      <nav id="nav" className={open ? "open" : undefined}>
        {links.map(([to, label, current]) => (
          <Link key={to} href={to} aria-current={current ? "page" : undefined} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        <Link href={videos} aria-current={pathname === videos ? "page" : undefined} onClick={() => setOpen(false)}>
          {t("Videos", "Video", "영상")}
        </Link>
        <Link href={consult} className="nav-book" onClick={() => setOpen(false)}>
          {t("Plan my tour", "Thiết kế tour", "맞춤 투어")}
        </Link>
        {/* narrow phones: languages move into the menu so the bar keeps 44px targets */}
        {langs("nav-langs")}
      </nav>
      <div className="header-actions">
        {langs("bar-langs")}
        <Link className="button" href={consult}>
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
