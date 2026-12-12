import { imgPath } from "@/lib/media-url";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "@/lib/admin/labels";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- layout ---------- */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children, title, actions }: { className?: string; children: ReactNode; title?: string; actions?: ReactNode }) {
  return (
    <section className={cx("overflow-hidden rounded-3xl border border-line bg-paper shadow-[0_18px_40px_-30px_rgba(11,30,58,.45)]", className)}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">{title}</h2>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone = "ink" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "ink" | "gold" | "red" | "green" }) {
  const color = { ink: "text-ink", gold: "text-gold", red: "text-red-700", green: "text-emerald-700" }[tone];
  return (
    <Card className="p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className={cx("mt-2 font-serif text-3xl font-semibold tabular-nums", color)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="px-5 py-12 text-center text-sm text-muted">{children}</p>;
}

/* ---------- badges ---------- */
const tones: Record<Tone, string> = {
  gray: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  red: "bg-rose-50 text-rose-800 ring-rose-200",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
  gold: "bg-[#fbf3e0] text-[#7a5a17] ring-[#ead6a6]",
};
export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone])}>
      <i className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {children}
    </span>
  );
}

/* ---------- buttons ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-night text-white hover:bg-ink shadow-sm",
  secondary: "border border-line bg-white text-ink hover:border-gold hover:text-ink",
  ghost: "text-muted hover:bg-black/5 hover:text-ink",
  danger: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
};
const buttonBase =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cx(buttonBase, variants[variant], className)} {...props} />;
}
export function LinkButton({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(buttonBase, variants[variant], className)} {...props} />;
}

/* ---------- form controls ---------- */
const control =
  "w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30 disabled:bg-slate-50";

export function Field({ label, error, hint, className, children }: { label: string; error?: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={cx("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      {children}
      {error ? <span className="text-xs text-rose-700">{error}</span> : hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}
/**
 * Optional fields, folded away so a form shows only what matters. Spans the whole form grid.
 * `open` when one of the folded fields has an error; `filled` counts the folded fields that hold a value, shown in the label.
 */
export function More({
  label = "Thêm chi tiết (không bắt buộc)",
  open,
  filled = 0,
  columns = 2,
  children,
}: {
  label?: string;
  open?: boolean;
  filled?: number;
  columns?: 1 | 2 | 3;
  children: ReactNode;
}) {
  const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" }[columns];
  return (
    <details open={open} className="group col-span-full rounded-xl border border-dashed border-line">
      <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted hover:text-ink">
        <span className="transition-transform group-open:rotate-90">▸</span>
        {label}
        {filled > 0 && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs text-ink">đã điền {filled}</span>}
      </summary>
      <div className={cx("grid gap-4 border-t border-dashed border-line p-4", grid)}>{children}</div>
    </details>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(control, className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(control, "pr-8", className)} {...props} />;
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(control, className)} {...props} />;
}

export function Alert({ tone = "red", children }: { tone?: "red" | "green" | "amber"; children: ReactNode }) {
  const c = { red: "border-rose-200 bg-rose-50 text-rose-800", green: "border-emerald-200 bg-emerald-50 text-emerald-800", amber: "border-amber-200 bg-amber-50 text-amber-900" }[tone];
  return (
    <div role={tone === "red" ? "alert" : "status"} className={cx("rounded-xl border px-4 py-3 text-sm", c)}>
      {children}
    </div>
  );
}

/* ---------- table ---------- */
/** compact: no minimum width, for narrow cards (e.g. half-width panels). */
export function Table({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className={cx("w-full border-collapse text-left text-sm", compact ? "min-w-[420px]" : "min-w-[720px]")}>{children}</table>
    </div>
  );
}
export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cx("border-b border-line bg-ivory/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted", className)}>{children}</th>;
}
export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cx("border-b border-line/70 px-4 py-3 align-top", className)}>{children}</td>;
}

/* ---------- travel look ---------- */
/** Photo banner at the top of a page. `image` is a path under /public/images. */
export function TravelHero({
  image,
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  image: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="adm-hero adm-rise mb-8 px-6 py-8 sm:px-10 sm:py-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative local banner */}
      <img src={imgPath(image)} alt="" />
      {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-gold-light">{eyebrow}</p>}
      <h1 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>
      {description && <p className="mt-3 max-w-xl text-sm text-white/75 sm:text-base">{description}</p>}
      {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
      {children}
    </section>
  );
}

/** Boarding-pass style figure; pass `href` to make it a link. */
export function Ticket({ label, value, hint, href, tone = "ink", delay = 0 }: { label: string; value: ReactNode; hint?: ReactNode; href?: string; tone?: "ink" | "gold" | "red" | "green"; delay?: number }) {
  const color = { ink: "text-ink", gold: "text-[#a8802f]", red: "text-rose-700", green: "text-emerald-700" }[tone];
  const body = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{label}</p>
      <p className={cx("mt-2 text-4xl font-semibold tabular-nums", color)}>{value}</p>
      {hint && <p className="mt-2 border-t border-dashed border-line pt-2 text-xs text-muted">{hint}</p>}
    </>
  );
  const cls = "adm-ticket adm-rise block px-6 py-5";
  return href ? (
    <Link href={href} className={cls} style={{ animationDelay: `${delay}ms` }}>
      {body}
    </Link>
  ) : (
    <div className={cls} style={{ animationDelay: `${delay}ms` }}>
      {body}
    </div>
  );
}

/** Gold call-to-action used on photo banners. */
export function HeroButton({ href, children, light = false }: { href: string; children: ReactNode; light?: boolean }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-transform hover:-translate-y-0.5",
        light ? "border border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20" : "bg-gold-light text-night shadow-[0_12px_30px_-10px_#e8c987]",
      )}
    >
      {children}
    </Link>
  );
}
