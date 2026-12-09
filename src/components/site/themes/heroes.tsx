import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import type { ReactNode } from "react";
import { LightHero } from "../light-hero";
import { translator, type Locale } from "@/lib/i18n";
import { contactLinks, marketFor, type Theme } from "@/lib/market";
import { cssVars, HeroArt, Orbit } from "../hero-art";
import { Icon } from "../icons";

type HeroProps = {
  locale: Locale;
  title: string;
  lead: string;
  contact: string;
  settings: { phone: string; whatsapp: string; zalo: string | null };
  /** Photos for the VI / KO frames. */
  images: string[];
  /** Tour posters circling the EN hero. */
  orbit: string[];
};

/** Home hero — a different scene for every market. */
export function HomeHero(props: HeroProps) {
  const theme: Theme = marketFor(props.locale).theme;
  if (theme === "royal") return <LightHero locale={props.locale} title={props.title} lead={props.lead} />;
  if (theme === "hanji") return <HanjiHero {...props} />;
  return <HeritageHero {...props} />;
}

/* ---------- shared copy ---------- */

function Words({ text, accentLast = 2 }: { text: string; accentLast?: number }) {
  const words = text.split(/\s+/);
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className={`word${i >= words.length - accentLast ? " accent" : ""}`} style={cssVars({ "--w": i })}>
            <span>{w}</span>
          </span>{" "}
        </span>
      ))}
    </>
  );
}

function HeroCopy({ locale, title, lead, contact, settings, eyebrow, badges }: HeroProps & { eyebrow: string; badges?: ReactNode }) {
  const t = translator(locale);
  const links = contactLinks(settings);
  const primary = marketFor(locale).channels[0];
  return (
    <div className="hero-copy">
      <p className="eyebrow light fade-up" style={cssVars({ "--d": ".3s" })}>
        <span className="line" />
        {eyebrow}
      </p>
      <h1>
        <Words text={title} accentLast={locale === "ko" ? 1 : 2} />
      </h1>
      <p className="lead fade-up" style={cssVars({ "--d": "1.1s" })}>
        {lead}
      </p>
      <div className="hero-cta fade-up" style={cssVars({ "--d": "1.3s" })}>
        <a className="button glow" href="#booking">
          {t("Plan your journey", "Nhận báo giá ngay", "무료 견적 받기")} <Icon name="arrow" />
        </a>
        <a className="ghost" href={links[primary]} target={primary === "phone" ? undefined : "_blank"} rel="noopener">
          <span className="pulse" />
          {primary === "zalo" ? `Zalo · ${contact}` : t(`Chat with ${contact}`, `Chat với ${contact}`, `WhatsApp 상담 · ${contact}`)}
        </a>
      </div>
      {badges && (
        <div className="hero-badges fade-up" style={cssVars({ "--d": "1.5s" })}>
          {badges}
        </div>
      )}
    </div>
  );
}

/** Photos cross-fading in a frame, CSS only. */
function Crossfade({ images, sizes }: { images: string[]; sizes: string }) {
  return (
    <div className="xfade" style={cssVars({ "--n": images.length })}>
      {images.map((src, i) => (
        <Image key={src + i} src={imgPath(src)} alt="" fill sizes={sizes} style={cssVars({ "--i": i })} priority={i === 0} />
      ))}
    </div>
  );
}

/* ---------- EN · heritage: night over the Dragon Bridge ---------- */

function HeritageHero(props: HeroProps) {
  return (
    <section className="hero hero-heritage" id="hero">
      <HeroArt />
      <div className="hero-inner">
        <HeroCopy {...props} eyebrow="DA NANG – HOI AN & HUE · PRIVATE DRIVER GUIDE" />
        <Orbit images={props.orbit} />
      </div>
      <a className="scroll-cue" href="#manifesto">
        <span />
        Scroll to explore
      </a>
    </section>
  );
}

/* ---------- KO · 한지 & 일월오봉도: sun, moon, five peaks, waves, pines ---------- */

function Pine({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M0 0 C4 -60 -6 -120 6 -190" stroke="#8a3a22" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M2 -80 C30 -96 60 -92 80 -84" stroke="#8a3a22" strokeWidth="5" fill="none" />
      <path d="M4 -140 C-24 -150 -50 -146 -66 -138" stroke="#8a3a22" strokeWidth="5" fill="none" />
      <g fill="#2f6b4f">
        <ellipse cx="78" cy="-92" rx="44" ry="14" />
        <ellipse cx="-62" cy="-146" rx="40" ry="13" />
        <ellipse cx="8" cy="-196" rx="52" ry="16" />
        <ellipse cx="18" cy="-118" rx="34" ry="11" />
      </g>
      <g fill="#3f8a63" opacity=".8">
        <ellipse cx="70" cy="-96" rx="26" ry="7" />
        <ellipse cx="0" cy="-200" rx="30" ry="8" />
      </g>
    </g>
  );
}

function HanjiHero(props: HeroProps) {
  const waves = Array.from({ length: 16 }, (_, i) => i);
  return (
    <section className="hero hero-hanji" id="hero">
      <svg className="scape" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="hj-peak" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2d6f73" />
            <stop offset="1" stopColor="#173f52" />
          </linearGradient>
          <linearGradient id="hj-peak2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f8a7e" />
            <stop offset="1" stopColor="#1f4d5c" />
          </linearGradient>
          <linearGradient id="hj-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#24508a" />
            <stop offset="1" stopColor="#1a2a4f" />
          </linearGradient>
        </defs>
        {/* red sun */}
        <g className="layer" data-depth=".06">
          <circle cx="1240" cy="250" r="64" fill="#d2442f" />
          <circle cx="1240" cy="250" r="92" fill="none" stroke="#d2442f" strokeOpacity=".18" strokeWidth="18" />
        </g>
        {/* five peaks: centre tallest, outer layers lighter — kept low so the sky holds the copy */}
        <g className="layer" data-depth=".14">
          <g transform="translate(0 175) scale(1 .75)">
          <path d="M-40 700 L180 430 L330 700Z" fill="url(#hj-peak2)" />
          <path d="M1110 700 L1280 420 L1480 700Z" fill="url(#hj-peak2)" />
          <path d="M240 700 L470 360 L700 700Z" fill="url(#hj-peak)" />
          <path d="M760 700 L990 350 L1210 700Z" fill="url(#hj-peak)" />
          <path d="M520 700 L730 250 L940 700Z" fill="url(#hj-peak)" />
          {/* ridge lines, like the painted screens */}
          <g stroke="#e9e1cf" strokeOpacity=".35" strokeWidth="2" fill="none">
            <path d="M730 250 L700 330 M730 250 L760 340 M720 300 L690 380 M745 310 L780 400" />
            <path d="M470 360 L450 430 M470 360 L495 440" />
            <path d="M990 350 L970 420 M990 350 L1012 430" />
          </g>
          </g>
        </g>
        {/* waves */}
        <g className="layer" data-depth=".24">
          <rect y="680" width="1440" height="220" fill="url(#hj-sea)" />
          <g className="hj-waves" fill="none" stroke="#f6f1e7" strokeWidth="3" strokeLinecap="round" opacity=".85">
            {waves.map((i) => (
              <path key={i} d={`M${i * 96 - 40} 720 q24 -30 48 0 q-14 -4 -16 10`} />
            ))}
            {waves.map((i) => (
              <path key={`b${i}`} d={`M${i * 96 + 8} 770 q24 -30 48 0 q-14 -4 -16 10`} opacity=".7" />
            ))}
            {waves.map((i) => (
              <path key={`c${i}`} d={`M${i * 96 - 20} 820 q24 -30 48 0 q-14 -4 -16 10`} opacity=".5" />
            ))}
          </g>
        </g>
        {/* pines */}
        <g className="layer" data-depth=".36">
          <Pine x={70} y={760} s={1.25} />
          <Pine x={1380} y={770} s={1.15} flip />
        </g>
      </svg>
      <div className="saekdong-v" aria-hidden="true" />
      <p className="vertical-mark" aria-hidden="true">
        다낭 · 호이안 · 후에
      </p>
      <div className="hero-inner">
        <HeroCopy
          {...props}
          eyebrow="DA NANG · HOI AN · HUE"
          badges={
            <>
              <span>#100%단독투어</span>
              <span>#선금0원</span>
              <span>#마지막날결제</span>
              <span>#인생샷</span>
            </>
          }
        />
        <div className="moon fade-up" style={cssVars({ "--d": ".8s" })} aria-hidden="true">
          <Crossfade images={props.images} sizes="(max-width: 900px) 70vw, 460px" />
          <span className="moon-seal">달</span>
        </div>
      </div>
      <a className="scroll-cue" href="#manifesto">
        <span />
        스크롤
      </a>
    </section>
  );
}
