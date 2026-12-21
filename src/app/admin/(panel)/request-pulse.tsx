"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { RequestPulse as Pulse } from "@/lib/admin/pulse";

type Toast = Pulse["latest"][number];
const POLL_MS = 25_000;

/** Short two-note chime; browsers may block it until the page has been clicked once (then it stays silent). */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.34);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    /* no audio */
  }
}

/**
 * Watches for new guest requests while the admin is open: polls /admin/pulse, updates the sidebar badge and
 * pops a toast (with a chime) for each request that arrived after the page was opened.
 */
export function RequestPulse({ onCount }: { onCount: (n: number) => void }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const onCountRef = useRef(onCount);
  useEffect(() => {
    onCountRef.current = onCount;
  });

  useEffect(() => {
    let stopped = false;
    async function poll() {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch("/admin/pulse", { cache: "no-store" });
        if (!res.ok || !res.headers.get("content-type")?.includes("json")) return;
        const data = (await res.json()) as Pulse;
        if (stopped) return;
        onCountRef.current(data.count);
        if (!seen.current) {
          seen.current = new Set(data.latest.map((r) => r.id)); // first look: everything already there is "old"
          return;
        }
        const fresh = data.latest.filter((r) => !seen.current!.has(r.id));
        if (!fresh.length) return;
        fresh.forEach((r) => seen.current!.add(r.id));
        setToasts((list) => [...fresh, ...list].slice(0, 4));
        chime();
        router.refresh();
      } catch {
        /* offline — try again next tick */
      }
    }
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  useEffect(() => {
    if (!toasts.length) return;
    const timer = window.setTimeout(() => setToasts((list) => list.slice(0, -1)), 15_000);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  if (!toasts.length) return null;
  return (
    <div className="adm-toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="adm-toast">
          <span className="adm-toast-bell" aria-hidden="true">
            🔔
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-light">
              {t.service?.endsWith("· Tour ghép") ? "Khách đặt tour ghép" : t.source === "callback" ? "Khách cần gọi lại" : "Khách đặt tour mới"}
            </p>
            <p className="truncate text-[15px] font-semibold text-white">{t.name}</p>
            <p className="truncate text-sm text-white/65">{t.service}</p>
            <Link
              href={`/admin/bookings/${t.id}`}
              onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
              className="mt-2 inline-flex min-h-9 items-center rounded-lg bg-gold-light px-3 text-sm font-semibold text-night hover:bg-white"
            >
              Xem & liên hệ →
            </Link>
          </div>
          <button
            type="button"
            className="adm-toast-x"
            aria-label="Đóng thông báo"
            onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
