import Image from "next/image";
import type { ReactNode } from "react";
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
  if (theme === "phohoi") return <PhoHoiHero {...props} />;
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
        <Image key={src + i} src={`/images/${src}`} alt="" fill sizes={sizes} style={cssVars({ "--i": i })} priority={i === 0} />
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

/* ---------- VI · phố Hội: sunset, roof tiles, lantern strings, flower lanterns on the river ---------- */

const strings = [
  { y: 70, sag: 60, n: 9, x0: -20, x1: 760 },
  { y: 40, sag: 70, n: 10, x0: 640, x1: 1460 },
];
const floats = Array.from({ length: 14 }, (_, i) => ({ x: (i * 71) % 100, y: 80 + ((i * 13) % 16), d: 18 + ((i * 7) % 14), delay: -((i * 3.1) % 20), s: 0.6 + ((i * 5) % 6) / 10 }));
const lanternColors = ["#e8432f", "#f2b632", "#d9302c", "#f08a2c", "#c72c48", "#f6c453"];

function catenary(x0: number, x1: number, y: number, sag: number) {
  return `M${x0} ${y} Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}`;
}
function pointOn(x0: number, x1: number, y: number, sag: number, t: number) {
  const cx = (x0 + x1) / 2,
    cy = y + sag * 2;
  return { x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1, y: (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t ** 2 * y };
}

function PhoHoiHero(props: HeroProps) {
  return (
    <section className="hero hero-phohoi" id="hero">
      <svg className="scape" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="ph-sun" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff1c2" />
            <stop offset=".3" stopColor="#f8c45a" stopOpacity=".8" />
            <stop offset="1" stopColor="#f39a3c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ph-river" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c8582c" />
            <stop offset=".35" stopColor="#5a1a14" />
            <stop offset="1" stopColor="#240706" />
          </linearGradient>
          <pattern id="ph-tiles" width="16" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 10 Q4 2 8 10 Q12 2 16 10" fill="none" stroke="#4a1410" strokeWidth="1.4" />
          </pattern>
        </defs>
        {/* sun */}
        <g className="layer" data-depth=".08">
          <circle cx="980" cy="560" r="300" fill="url(#ph-sun)" />
          <circle cx="980" cy="560" r="80" fill="#fff0c4" opacity=".95" />
        </g>
        {/* far rooftops */}
        <g className="layer" data-depth=".16" fill="#7a2418" opacity=".55">
          <path d="M0 600 V540 h60 l20-26 h70 l20 26 h40 v-30 l30-20 h80 l30 20 v30 h60 l16-22 h90 l16 22 h70 v-40 l26-18 h70 l26 18 v40 h60 l20-24 h80 l20 24 h90 v-30 l30-22 h90 l30 22 v30 h70 l18-20 h70 l18 20 h80 V600Z" />
        </g>
        {/* row houses with yin-yang tile roofs */}
        <g className="layer" data-depth=".26">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
            const x = i * 150 - 20,
              h = 120 + ((i * 37) % 60),
              top = 640 - h;
            return (
              <g key={i}>
                <rect x={x + 6} y={top} width="138" height={h + 20} fill={i % 3 === 1 ? "#d89a2a" : "#c4822a"} />
                <rect x={x + 6} y={top} width="138" height={h + 20} fill="#3a0e0c" opacity={0.45 + (i % 2) * 0.1} />
                <path d={`M${x - 6} ${top + 4} Q${x + 75} ${top - 34} ${x + 156} ${top + 4} L${x + 150} ${top + 14} L${x} ${top + 14}Z`} fill="#4a1410" />
                <path d={`M${x - 6} ${top + 4} Q${x + 75} ${top - 34} ${x + 156} ${top + 4}`} fill="url(#ph-tiles)" opacity=".6" />
                <g className="win" fill="#ffd27a">
                  <rect x={x + 26} y={top + 40} width="26" height="34" rx="2" style={cssVars({ "--d": `${i * 0.4}s` })} />
                  <rect x={x + 96} y={top + 40} width="26" height="34" rx="2" style={cssVars({ "--d": `${i * 0.4 + 1}s` })} />
                  <rect x={x + 56} y={top + 92} width="36" height={h - 70} rx="2" opacity=".75" style={cssVars({ "--d": `${i * 0.3}s` })} />
                </g>
              </g>
            );
          })}
        </g>
        {/* Japanese covered bridge */}
        <g className="layer" data-depth=".34">
          <path d="M520 668 Q720 600 920 668 V690 H520Z" fill="#2a0806" />
          <rect x="600" y="600" width="240" height="48" fill="#3a0e0c" />
          <path d="M570 606 Q720 548 870 606 L860 618 H580Z" fill="#240706" />
          <path d="M570 606 Q720 548 870 606" fill="url(#ph-tiles)" opacity=".7" />
          <path d="M690 560 h60 l10 14 h-80Z" fill="#240706" />
          <g fill="#ffcc6a">
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={616 + i * 46} y="614" width="22" height="22" rx="2" className="win" style={cssVars({ "--d": `${i * 0.5}s` })} />
            ))}
          </g>
        </g>
        {/* river with reflections */}
        <g className="layer" data-depth=".42">
          <rect y="680" width="1440" height="220" fill="url(#ph-river)" />
          <g className="shimmer" stroke="#ffd27a" strokeLinecap="round">
            <path d="M900 712h160" />
            <path d="M930 740h100" opacity=".7" />
            <path d="M860 772h220" opacity=".5" />
            <path d="M600 720h80" opacity=".5" />
            <path d="M300 760h120" opacity=".4" />
          </g>
        </g>
        {/* lantern strings */}
        <g className="strings">
          {strings.map((s, si) => (
            <g key={si}>
              <path d={catenary(s.x0, s.x1, s.y, s.sag)} fill="none" stroke="#2a0806" strokeWidth="1.5" opacity=".8" />
              {Array.from({ length: s.n }, (_, i) => {
                const p = pointOn(s.x0, s.x1, s.y, s.sag, (i + 0.5) / s.n);
                const c = lanternColors[(i + si * 3) % lanternColors.length];
                return (
                  <g key={i} className="hang" style={cssVars({ "--o": `${p.x}px ${p.y}px`, "--d": `${-(i * 0.7 + si)}s` })}>
                    <line x1={p.x} y1={p.y} x2={p.x} y2={p.y + 14} stroke="#2a0806" />
                    <ellipse cx={p.x} cy={p.y + 34} rx="15" ry="20" fill={c} />
                    <ellipse cx={p.x} cy={p.y + 34} rx="15" ry="20" fill="url(#ph-sun)" opacity=".55" />
                    <rect x={p.x - 7} y={p.y + 12} width="14" height="4" fill="#2a0806" />
                    <rect x={p.x - 7} y={p.y + 52} width="14" height="4" fill="#2a0806" />
                    <line x1={p.x} y1={p.y + 56} x2={p.x} y2={p.y + 70} stroke={c} strokeWidth="2" />
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      </svg>
      {/* flower lanterns drifting on the river */}
      <div className="hoadang" aria-hidden="true">
        {floats.map((f, i) => (
          <i key={i} style={cssVars({ "--x": `${f.x}%`, "--y": `${f.y}%`, "--dur": `${f.d}s`, "--delay": `${f.delay}s`, "--s": f.s })} />
        ))}
      </div>
      <div className="hero-inner">
        <HeroCopy
          {...props}
          eyebrow="ĐÀ NẴNG · HỘI AN · HUẾ"
          badges={
            <>
              <span>✓ Xe 4 · 7 · 16 chỗ</span>
              <span>✓ Không cọc</span>
              <span>✓ Thanh toán ngày cuối</span>
            </>
          }
        />
        <div className="arch-frame fade-up" style={cssVars({ "--d": ".9s" })} aria-hidden="true">
          <Crossfade images={props.images} sizes="(max-width: 900px) 70vw, 420px" />
          <span className="arch-tag">Phố Hội · lên đèn</span>
        </div>
      </div>
      <a className="scroll-cue" href="#manifesto">
        <span />
        Cuộn để khám phá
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
