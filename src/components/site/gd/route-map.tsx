"use client";

import { translator, type Locale } from "@/lib/i18n";

/**
 * A hand-drawn style map of the central coast (schematic, not to scale): one golden route through the six
 * destinations guests ask about most. Each pin is a button that filters the tour list below.
 */
const PINS: { slug: string; x: number; y: number; side: "l" | "r"; short: [string, string, string] }[] = [
  { slug: "hue", x: 92, y: 78, side: "r", short: ["Hue", "Huế", "후에"] },
  { slug: "hai-van-pass", x: 196, y: 176, side: "l", short: ["Hai Van Pass", "Đèo Hải Vân", "하이반 고개"] },
  { slug: "da-nang", x: 292, y: 238, side: "l", short: ["Da Nang", "Đà Nẵng", "다낭"] },
  { slug: "son-tra", x: 384, y: 196, side: "l", short: ["Son Tra", "Sơn Trà", "선짜"] },
  { slug: "ba-na-hills", x: 178, y: 300, side: "l", short: ["Ba Na Hills", "Bà Nà Hills", "바나힐"] },
  { slug: "hoi-an", x: 362, y: 380, side: "r", short: ["Hoi An", "Hội An", "호이안"] },
];

// Hue → Hai Van → Da Nang → Son Tra → (back) → Ba Na → Hoi An, drawn as one flowing line
export const ROUTE_PATH =
  "M92 78 C 130 110, 160 140, 196 176 S 250 230, 292 238 S 370 226, 384 196 C 396 170, 340 168, 312 206 S 210 262, 178 300 S 250 372, 362 380";

export function RouteMap({
  locale,
  names,
  counts,
  active,
  onPick,
}: {
  locale: Locale;
  names: Record<string, string>;
  counts: Record<string, number>;
  active: string;
  onPick: (slug: string) => void;
}) {
  const t = translator(locale);
  return (
    <figure className="gd-rmap">
      <svg viewBox="0 0 470 450" role="presentation" aria-hidden="true" focusable="false" className="gd-rmap-art">
        <defs>
          <linearGradient id="rm-route" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F7D98B" />
            <stop offset="1" stopColor="#d4a24c" />
          </linearGradient>
        </defs>
        <path className="gd-rmap-coast" d="M250 0 C 300 70, 330 120, 360 150 C 430 150, 440 230, 400 262 C 380 300, 410 360, 440 450" />
        {/* hills, drawn like an old travel map */}
        <g className="gd-rmap-hills">
          <path d="M120 250 l18 -26 l18 26 M150 262 l14 -20 l14 20 M96 300 l16 -22 l16 22 M210 120 l16 -22 l16 22 M238 132 l12 -16 l12 16" />
        </g>
        {/* little waves */}
        <g className="gd-rmap-waves">
          <path d="M420 110 q6 -5 12 0 t12 0 M430 330 q6 -5 12 0 t12 0 M400 420 q6 -5 12 0 t12 0" />
        </g>
        <text className="gd-rmap-sealabel" x="432" y="210" transform="rotate(90 432 210)">
          {t("EAST SEA", "BIỂN ĐÔNG", "동해")}
        </text>
        {/* the route: a faint bed, the drawn line, and a light that travels along it */}
        <path className="gd-rmap-route-bed" d={ROUTE_PATH} />
        <path className="gd-rmap-route" d={ROUTE_PATH} pathLength={1} stroke="url(#rm-route)" />
        <circle className="gd-rmap-traveller" r="4.5">
          <animateMotion dur="11s" begin="2.6s" repeatCount="indefinite" path={ROUTE_PATH} />
        </circle>
        {/* compass */}
        <g className="gd-rmap-compass" transform="translate(48 396)">
          <circle r="22" />
          <path d="M0 -17 L5 0 L0 17 L-5 0 Z" />
          <text y="-27" textAnchor="middle">N</text>
        </g>
      </svg>

      <ul className="gd-rmap-pins">
        {PINS.map((p, i) => {
          const on = active === p.slug;
          const n = counts[p.slug] ?? 0;
          return (
            <li key={p.slug} className={`is-${p.side}`} style={{ left: `${(p.x / 470) * 100}%`, top: `${(p.y / 450) * 100}%`, animationDelay: `${0.5 + i * 0.18}s` }}>
              <button
                type="button"
                className={`gd-rmap-pin${on ? " is-on" : ""}`}
                aria-pressed={on}
                aria-label={`${names[p.slug] ?? p.short[1]} · ${t(`${n} tours`, `${n} tour`, `투어 ${n}개`)}`}
                onClick={() => onPick(on ? "" : p.slug)}
              >
                <i aria-hidden="true" />
                <span>
                  <b>{t(...p.short)}</b>
                  <small>{t(`${n} tours`, `${n} tour`, `투어 ${n}개`)}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <figcaption>{t("Tap a place to see the journeys that pass through it", "Chạm vào một điểm để xem các hành trình đi qua", "장소를 눌러 지나가는 여정을 확인하세요")}</figcaption>
    </figure>
  );
}
