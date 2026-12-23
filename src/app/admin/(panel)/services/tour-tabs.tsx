import Link from "next/link";
import type { TourBoardRow } from "@/lib/admin/bookings";
import { categoryOf } from "@/lib/tour-catalog";

export type TourKind = "all" | "multi" | "day" | "join";

/** Which kind of tour a row is in Admin → Tour: join-in tours live apart (Tour ghép), the rest by length. */
export const tourKind = (r: Pick<TourBoardRow, "id" | "type" | "days" | "joinTour">): TourKind | null =>
  r.type !== "tour" ? null : r.joinTour ? "join" : categoryOf(r) === "multi" ? "multi" : "day";

const TABS: { kind: TourKind; label: string; href: string }[] = [
  { kind: "all", label: "Tất cả", href: "/admin/services" },
  { kind: "multi", label: "Tour dài ngày", href: "/admin/services?cat=multi" },
  { kind: "day", label: "Daily tour", href: "/admin/services?cat=day" },
  { kind: "join", label: "Tour ghép", href: "/admin/join-tours" },
];

/** The kinds of tour under Admin → Tour, same as the sub-items in the menu. */
export function TourTabs({ current, counts }: { current: TourKind; counts: Record<TourKind, number> }) {
  return (
    <nav className="mb-6 flex flex-wrap gap-2" aria-label="Loại tour">
      {TABS.map((t) => (
        <Link
          key={t.kind}
          href={t.href}
          aria-current={current === t.kind ? "page" : undefined}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
            current === t.kind ? "border-night bg-night text-white" : "border-line bg-white text-ink hover:border-gold"
          }`}
        >
          {t.label}
          <small className={`rounded-full px-1.5 text-xs ${current === t.kind ? "bg-white/15" : "bg-black/5 text-muted"}`}>{counts[t.kind]}</small>
        </Link>
      ))}
    </nav>
  );
}
