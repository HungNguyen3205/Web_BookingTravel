import { encodeQr } from "@/lib/qr";

const WA_PATH =
  "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z";

const BRANDS = {
  zalo: { from: "#0a4fd6", to: "#0068ff", eye: "#0052cc" },
  whatsapp: { from: "#054d2b", to: "#08703f", eye: "#054d2b" },
} as const;

/** Finder "eye": a 7×7 ring (1 module thick) with softly rounded corners — rounder than this and some scanners miss it. */
function roundedRing(x: number, y: number, r = 0.5, ri = 0.3) {
  const box = (x0: number, y0: number, w: number, rr: number) =>
    `M${x0 + rr} ${y0}h${w - 2 * rr}a${rr} ${rr} 0 0 1 ${rr} ${rr}v${w - 2 * rr}a${rr} ${rr} 0 0 1 -${rr} ${rr}h-${w - 2 * rr}a${rr} ${rr} 0 0 1 -${rr} -${rr}v-${w - 2 * rr}a${rr} ${rr} 0 0 1 ${rr} -${rr}Z`;
  return box(x, y, 7, r) + box(x + 1, y + 1, 5, ri);
}

/**
 * A styled QR code (server-rendered SVG): soft rounded modules in a brand gradient, rounded finder "eyes" and the
 * brand mark in the middle. Error correction level H keeps it scannable with the centre covered.
 */
export function BrandQr({ url, brand, label }: { url: string; brand: keyof typeof BRANDS; label: string }) {
  const { size, dark, finder } = encodeQr(url, "H");
  const q = 2; // quiet zone (modules)
  const view = size + q * 2;
  const c = BRANDS[brand];
  const id = `qr-${brand}`;
  // logo hole: about 22% of the width, centred, on whole modules
  const hole = Math.round(size * 0.24) | 1;
  const h0 = (size - hole) / 2;
  const inHole = (x: number, y: number) => x >= h0 - 0.5 && x < h0 + hole - 0.5 && y >= h0 - 0.5 && y < h0 + hole - 0.5;

  const dots: string[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (dark[y][x] && !finder[y][x] && !inHole(x, y)) {
        // soft rounded squares: stylish, and they keep the module grid crisp for every scanner
        const x0 = x + q + 0.06;
        const y0 = y + q + 0.06;
        dots.push(`M${x0 + 0.26} ${y0}h.36a.26 .26 0 0 1 .26 .26v.36a.26 .26 0 0 1-.26 .26h-.36a.26 .26 0 0 1-.26-.26v-.36a.26 .26 0 0 1 .26-.26Z`);
      }
  const eyes = [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ].map(([x, y]) => [x + q, y + q]);
  const center = q + size / 2;
  const logo = hole - 1;

  return (
    <svg viewBox={`0 0 ${view} ${view}`} role="img" aria-label={label} className="bqr">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.from} />
          <stop offset="1" stopColor={c.to} />
        </linearGradient>
      </defs>
      <rect width={view} height={view} rx={2.4} fill="#fff" />
      <path d={dots.join("")} fill={`url(#${id})`} />
      {eyes.map(([x, y]) => (
        <g key={`${x}-${y}`} fill={c.eye}>
          <path fillRule="evenodd" d={roundedRing(x, y)} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.6} />
        </g>
      ))}
      <rect x={center - logo / 2 - 0.4} y={center - logo / 2 - 0.4} width={logo + 0.8} height={logo + 0.8} rx={1.6} fill="#fff" />
      {brand === "zalo" ? (
        <g>
          <rect x={center - logo / 2} y={center - logo / 2} width={logo} height={logo} rx={logo * 0.26} fill={`url(#${id})`} />
          <text x={center} y={center + logo * 0.13} textAnchor="middle" fontSize={logo * 0.36} fontWeight={800} fill="#fff" fontFamily="Arial, Helvetica, sans-serif">
            Zalo
          </text>
        </g>
      ) : (
        <g>
          <circle cx={center} cy={center} r={logo / 2} fill="#25d366" />
          <path d={WA_PATH} fill="#fff" transform={`translate(${center - logo * 0.36} ${center - logo * 0.36}) scale(${(logo * 0.72) / 24})`} />
        </g>
      )}
    </svg>
  );
}
