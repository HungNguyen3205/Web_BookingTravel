import type { BrandSettings } from "./types";

/** Font stacks that carry full Vietnamese diacritics. The website loads the web font itself; the rest of the stack is the fallback. */
export const FONTS: Record<string, string> = {
  Roboto: 'Roboto, "Segoe UI", system-ui, sans-serif',
  "Be Vietnam Pro": '"Be Vietnam Pro", Roboto, "Segoe UI", system-ui, sans-serif',
  Inter: 'Inter, Roboto, "Segoe UI", system-ui, sans-serif',
  Arial: "Arial, Helvetica, sans-serif",
  Georgia: 'Georgia, "Times New Roman", serif',
  "Noto Serif": 'var(--font-serif,"Noto Serif"), "Noto Serif", Georgia, "Times New Roman", serif',
  Lora: 'Lora, Georgia, "Times New Roman", serif',
};

export const defaultBrand: BrandSettings = {
  font: "Roboto",
  headingFont: "Roboto",
  textColor: "#24324a",
  headingColor: "#0b1e3a",
  accentColor: "#e2742f",
  buttonColor: "#c2541a",
  buttonTextColor: "#ffffff",
  buttonStyle: "solid",
  spacing: "normal",
  radius: 12,
  fontSize: 17,
  toc: true,
  profile: "",
};

/** This app's own website, until somebody saves other settings for it: the navy, gold and serif headings of its pages. */
export const homeBrand: BrandSettings = { ...defaultBrand, headingFont: "Noto Serif", headingColor: "#0b1a2c", accentColor: "#b48a4f", buttonColor: "#d9b566", buttonTextColor: "#0b1a2c", buttonStyle: "pill", radius: 14 };

const hex = (v: unknown, fallback: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fallback);
const pick = <T extends string>(v: unknown, list: readonly T[], fallback: T) => (list.includes(v as T) ? (v as T) : fallback);
const num = (v: unknown, min: number, max: number, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback);

/** Every value that reaches the generated CSS is checked here, so a setting can never inject CSS. */
export function cleanBrand(input: unknown): BrandSettings {
  const b = (input ?? {}) as Partial<BrandSettings>;
  const d = defaultBrand;
  return {
    font: pick(b.font, Object.keys(FONTS), d.font),
    headingFont: pick(b.headingFont, Object.keys(FONTS), d.headingFont),
    textColor: hex(b.textColor, d.textColor),
    headingColor: hex(b.headingColor, d.headingColor),
    accentColor: hex(b.accentColor, d.accentColor),
    buttonColor: hex(b.buttonColor, d.buttonColor),
    buttonTextColor: hex(b.buttonTextColor, d.buttonTextColor),
    buttonStyle: pick(b.buttonStyle, ["solid", "outline", "pill"], d.buttonStyle),
    spacing: pick(b.spacing, ["compact", "normal", "airy"], d.spacing),
    radius: num(b.radius, 0, 32, d.radius),
    fontSize: num(b.fontSize, 14, 22, d.fontSize),
    toc: typeof b.toc === "boolean" ? b.toc : d.toc,
    profile: typeof b.profile === "string" ? b.profile.slice(0, 6000) : "",
  };
}

/**
 * The one stylesheet of an article: editor canvas, preview, website and exported HTML all use it.
 * Everything sits under `.dbs-article`, so it cannot disturb the page it is pasted into.
 */
export function brandCss(input: unknown, scope = ".dbs-article"): string {
  const b = cleanBrand(input);
  const gap = { compact: 0.9, normal: 1.25, airy: 1.7 }[b.spacing];
  const lh = { compact: 1.6, normal: 1.75, airy: 1.9 }[b.spacing];
  const button =
    b.buttonStyle === "outline"
      ? `background:transparent;color:${b.buttonColor};border:2px solid ${b.buttonColor};border-radius:${b.radius}px`
      : `background:${b.buttonColor};color:${b.buttonTextColor};border:2px solid ${b.buttonColor};border-radius:${b.buttonStyle === "pill" ? "999px" : `${b.radius}px`}`;
  const rules: [string, string][] = [
    ["", `font-family:${FONTS[b.font]};font-size:${b.fontSize}px;line-height:${lh};color:${b.textColor};overflow-wrap:break-word`],
    ["*", "box-sizing:border-box"],
    [".dbs-content>*", `margin:0 0 ${gap}em`],
    ["p", `margin:0 0 ${gap}em`],
    ["h1", `margin:0 0 .5em;font-family:${FONTS[b.headingFont]};font-size:2.1em;line-height:1.2;font-weight:700;color:${b.headingColor}`],
    ["h2", `margin:1.7em 0 .6em;font-family:${FONTS[b.headingFont]};font-size:1.55em;line-height:1.28;font-weight:700;color:${b.headingColor}`],
    ["h3", `margin:1.4em 0 .5em;font-family:${FONTS[b.headingFont]};font-size:1.22em;line-height:1.35;font-weight:700;color:${b.headingColor}`],
    [".dbs-content>:first-child", "margin-top:0"],
    ["a", `color:${b.headingColor};text-decoration:underline;text-decoration-color:${b.accentColor};text-underline-offset:3px`],
    ["ul", "list-style:disc;padding-left:1.4em"],
    ["ol", "list-style:decimal;padding-left:1.4em"],
    ["li", "margin:.35em 0"],
    ["li>p", "margin:0 0 .4em"],
    ["li::marker", `color:${b.accentColor}`],
    ["hr", `border:0;border-top:1px solid ${b.accentColor}55;margin:2em 0`],
    ["blockquote", `margin:0 0 ${gap}em;padding:.9em 1.3em;border-left:4px solid ${b.accentColor};background:${b.accentColor}0d;border-radius:0 ${b.radius}px ${b.radius}px 0;color:${b.headingColor};font-style:italic`],
    ["blockquote>:last-child", "margin-bottom:0"],
    [".dbs-callout", `margin:0 0 ${gap}em;padding:1em 1.2em;border-radius:${b.radius}px;border:1px solid #b9cdea;border-left:5px solid #2f62a8;background:#f1f6fd`],
    [".dbs-callout>:last-child", "margin-bottom:0"],
    [".dbs-tone-tip", "border-color:#b3d9c4;border-left-color:#1f8a5b;background:#f0f9f4"],
    [".dbs-tone-warning", "border-color:#f0cf9b;border-left-color:#c77710;background:#fff8ec"],
    [".dbs-table", `margin:0 0 ${gap}em;overflow-x:auto`],
    ["table", "width:100%;border-collapse:collapse;font-size:.95em"],
    ["th,td", "border:1px solid #d5dce6;padding:.6em .8em;text-align:left;vertical-align:top;min-width:90px"],
    ["th", `background:${b.headingColor}0f;color:${b.headingColor};font-weight:700`],
    ["td>:last-child,th>:last-child", "margin-bottom:0"],
    [".dbs-fig", `margin:1.6em 0;max-width:100%`],
    [".dbs-fig img", `display:block;width:100%;height:auto;border-radius:${b.radius}px`],
    [".dbs-fig figcaption", "margin-top:.6em;text-align:center;font-size:.85em;line-height:1.5;color:#5f6c80"],
    ...[25, 33, 50, 66, 75, 100].map((w): [string, string] => [`.dbs-w-${w}`, `width:${w}%`]),
    [".dbs-al-center", "margin-left:auto;margin-right:auto"],
    [".dbs-al-left", "margin-left:0;margin-right:auto"],
    [".dbs-al-right", "margin-left:auto;margin-right:0"],
    ...(["16:9", "4:3", "1:1", "3:4"] as const).map((r): [string, string] => [`.dbs-r-${r.replace(":", "x")} img`, `aspect-ratio:${r.replace(":", "/")};object-fit:cover`]),
    [".dbs-contain img", "object-fit:contain;background:#eef1f5"],
    ...["top", "bottom", "left", "right"].map((f): [string, string] => [`.dbs-fo-${f} img`, `object-position:${f}`]),
    [".dbs-gallery", "display:grid;gap:14px;margin:1.6em 0"],
    [".dbs-cols-2", "grid-template-columns:repeat(2,minmax(0,1fr))"],
    [".dbs-cols-3", "grid-template-columns:repeat(3,minmax(0,1fr))"],
    [".dbs-gallery .dbs-fig", "margin:0"],
    [".dbs-cta", `margin:2em 0;padding:1.5em;border-radius:${b.radius}px;background:${b.headingColor}0a;text-align:center`],
    [".dbs-cta p", "margin:0 0 1em"],
    [".dbs-cta.dbs-ta-left", "text-align:left"],
    [".dbs-cta.dbs-ta-right", "text-align:right"],
    [".dbs-btn", `display:inline-block;padding:.75em 1.6em;font-weight:700;text-decoration:none;line-height:1.3;${button}`],
    [".dbs-btn:hover", "opacity:.9"],
    // spelled out in full: many websites style every <nav> and <nav a> as a menu bar
    [".dbs-toc", `display:block;letter-spacing:normal;text-transform:none;margin:0 0 2em;padding:1.1em 1.4em;border:1px solid #d5dce6;border-radius:${b.radius}px;background:#fafbfd;font-size:.95em`],
    [".dbs-toc-title", `margin:0 0 .5em;font-weight:700;color:${b.headingColor}`],
    [".dbs-toc a", "display:inline;padding:0;font-size:inherit;letter-spacing:normal;text-transform:none;white-space:normal;opacity:1"],
    [".dbs-toc a::after", "content:none"],
    [".dbs-toc ol", "margin:0;padding-left:1.3em"],
    [".dbs-toc ol ol", "list-style:circle"],
    [".dbs-lead", `margin:0 0 1.6em;font-size:1.15em;color:${b.headingColor}`],
  ];
  const css = rules.map(([sel, body]) => `${sel.split(",").map((s) => (s ? `${scope} ${s}` : scope)).join(",")}{${body}}`).join("\n");
  return `${css}\n@media (max-width:640px){${scope} .dbs-gallery{grid-template-columns:minmax(0,1fr)}${scope} .dbs-fig{width:100%}${scope} .dbs-gallery.dbs-cols-3{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
}
