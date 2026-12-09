import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import type { CSSProperties } from "react";

export const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;

/* Deterministic positions so server and client markup always match. */
const lanterns = Array.from({ length: 11 }, (_, i) => {
  const dur = 14 + ((i * 5) % 11);
  return { x: (i * 37 + 11) % 96, s: 0.6 + ((i * 7) % 5) / 7, dur, delay: -((i * 2.7) % dur) };
});
const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 53) % 100, y: (i * 29) % 55, d: (i % 7) * 0.6, z: 1 + (i % 3) }));

/** Animated night-to-dawn landscape: stars, layered mountains, sea, Dragon Bridge and floating lanterns. */
export function HeroArt() {
  return (
    <>
      <div className="sky">
        {stars.map((s, i) => (
          <i key={i} className="star" style={cssVars({ "--x": `${s.x}%`, "--y": `${s.y}%`, "--d": `${s.d}s`, "--z": `${s.z}px` })} />
        ))}
      </div>
      <svg className="scape" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="sun" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffe7b0" />
            <stop offset=".35" stopColor="#f3b76a" stopOpacity=".55" />
            <stop offset="1" stopColor="#f3b76a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b4f7a" />
            <stop offset="1" stopColor="#1b2b4d" />
          </linearGradient>
          <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#22355c" />
            <stop offset="1" stopColor="#0f1f3b" />
          </linearGradient>
          <linearGradient id="m3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#112442" />
            <stop offset="1" stopColor="#07152b" />
          </linearGradient>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a3f69" />
            <stop offset=".5" stopColor="#0d1f3c" />
            <stop offset="1" stopColor="#06152b" />
          </linearGradient>
        </defs>
        <g className="layer" data-depth=".08">
          <circle cx="1010" cy="520" r="260" fill="url(#sun)" />
          <circle cx="1010" cy="520" r="62" fill="#ffe2a6" opacity=".9" />
        </g>
        <g className="layer" data-depth=".16">
          <path
            fill="url(#m1)"
            d="M0 560 L120 500 L220 530 L340 440 L460 520 L560 470 L700 545 L820 430 L940 505 L1060 455 L1200 530 L1320 470 L1440 520 V900 H0Z"
          />
        </g>
        <g className="layer" data-depth=".26">
          <path
            fill="url(#m2)"
            d="M0 610 L90 590 L170 520 L250 600 L380 560 L470 610 L1000 620 L1100 560 L1180 520 L1260 575 L1360 545 L1440 590 V900 H0Z"
          />
        </g>
        <g className="layer" data-depth=".34">
          <rect y="625" width="1440" height="275" fill="url(#sea)" />
          <g className="shimmer" stroke="#f6cf86" strokeLinecap="round">
            <path d="M930 650h160" />
            <path d="M960 672h100" opacity=".7" />
            <path d="M890 696h220" opacity=".5" />
            <path d="M970 724h80" opacity=".6" />
            <path d="M920 760h170" opacity=".35" />
          </g>
        </g>
        <g className="layer" data-depth=".46">
          <path fill="url(#m3)" d="M0 900 V700 L60 660 L95 610 L125 650 L170 600 L205 655 L250 690 L330 700 V900Z" />
          <path fill="url(#m3)" d="M1440 900 V690 L1390 670 L1350 630 L1300 680 L1240 705 V900Z" />
          <g className="dragon" fill="none" stroke="#e8c987" strokeWidth="3" strokeLinecap="round">
            <path d="M300 742 H1300" />
            <path
              d="M380 742 C420 690 470 690 510 742 S600 794 640 742 S730 690 770 742 S860 794 900 742 S990 690 1030 742 S1120 794 1160 742"
              opacity=".85"
            />
            <path d="M360 742 q-14-22 4-34 q10 10 -4 34" opacity=".9" />
          </g>
          <g fill="#e8c987" className="bridge-lights">
            {Array.from({ length: 21 }, (_, i) => (
              <circle key={i} cx={320 + i * 47} cy="742" r="2.2" style={cssVars({ "--d": `${i * 0.15}s` })} />
            ))}
          </g>
        </g>
      </svg>
      <div className="lanterns" aria-hidden="true">
        {lanterns.map((l, i) => (
          <i
            key={i}
            className="lantern"
            style={cssVars({ "--x": `${l.x}%`, "--s": l.s, "--dur": `${l.dur}s`, "--delay": `${l.delay}s` })}
          />
        ))}
      </div>
    </>
  );
}

/** Day medallions orbiting the Ba Na Hills medallion. */
export function Orbit({ images }: { images: string[] }) {
  return (
    <div className="orbit-wrap" aria-hidden="true">
      <div className="ring r1" />
      <div className="ring r2" />
      <div className="orbit">
        {images.map((src, i) => (
          <span key={src + i} style={cssVars({ "--i": i })}>
            <Image src={imgPath(src)} alt="" width={120} height={120} sizes="120px" />
          </span>
        ))}
      </div>
      <div className="orbit-core">
        <Image src="/images/day-3.webp" alt="" width={260} height={260} sizes="260px" loading="eager" fetchPriority="high" />
      </div>
    </div>
  );
}
