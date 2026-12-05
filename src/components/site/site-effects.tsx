"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Page-wide motion, attached once after the page streams in:
 * preloader exit, scroll progress, scroll reveals, count-up numbers, hero parallax,
 * the word-by-word manifesto and 3D tilt on cards. Respects prefers-reduced-motion.
 */
export function SiteEffects() {
  const pathname = usePathname();
  // Re-attached on every page change: each page brings its own parallax / reveal / count-up nodes.
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const calm = reduced || document.documentElement.dataset.theme === "royal";
    const fine = matchMedia("(pointer: fine)").matches;
    // HTMLElement typing also covers the SVG <g> layers (both expose .style and .dataset).
    const $ = (s: string) => document.querySelector<HTMLElement>(s);
    const $$ = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];

    const unload = window.setTimeout(() => document.body.classList.remove("is-loading"), calm ? 0 : 700);

    /* count-up numbers */
    const countUp = (root: Element) =>
      root.querySelectorAll<HTMLElement>("[data-count]").forEach((n) => {
        const end = Number(n.dataset.count),
          suffix = n.dataset.suffix ?? "",
          t0 = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / 1600);
          n.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

    /* reveal on scroll — also picks up nodes added later (e.g. tour filter) */
    const io =
      !calm && "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) =>
              entries.forEach((e) => {
                if (!e.isIntersecting) return;
                e.target.classList.add("in");
                countUp(e.target);
                io!.unobserve(e.target);
              }),
            { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
          )
        : null;
    const observeAll = () =>
      $$(".reveal:not(.in)").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));
    observeAll();
    if (!io) $$("[data-count]").forEach((n) => (n.textContent = (n.dataset.count ?? "") + (n.dataset.suffix ?? "")));
    const main = $("main");
    const mo = new MutationObserver(observeAll);
    if (main) mo.observe(main, { childList: true, subtree: true });

    /* scroll-linked effects */
    const layers = $$(".hero [data-depth]");
    const heroBg = $('[data-hero-depth="bg"]');
    const heroTitle = $('[data-hero-depth="title"]');
    const parallax = $$("[data-parallax]");
    const words = $$(".mw");
    const manifesto = $(".manifesto-text");
    const progress = $("#progress");
    let mouseX = 0,
      mouseY = 0,
      ticking = false;

    const frame = () => {
      ticking = false;
      const y = window.scrollY,
        h = window.innerHeight;
      if (progress)
        progress.style.transform = `scaleX(${y / Math.max(1, document.documentElement.scrollHeight - h)})`;
      if (!reduced && y < h * 1.25) {
        if (heroBg) {
          heroBg.style.transform = `translate3d(${(mouseX * -14).toFixed(1)}px, ${(y * 0.22 + mouseY * -8).toFixed(1)}px, 0) scale(1.07)`;
        }
        if (heroTitle) {
          heroTitle.style.transform = `translate3d(${(mouseX * 12).toFixed(1)}px, ${(y * -0.06 + mouseY * 6).toFixed(1)}px, 0)`;
        }
      }
      if (calm) return;
      if (y < h * 1.2) {
        layers.forEach((l) => {
          const d = Number(l.dataset.depth);
          l.style.transform = `translate(${mouseX * d * -40}px,${y * d * 0.9}px)`;
        });
        const orbit = $(".orbit-wrap");
        if (orbit) orbit.style.transform = `translate(${mouseX * -14}px,${y * -0.12 + mouseY * -10}px)`;
        const copy = $(".hero-copy");
        if (copy) {
          copy.style.transform = `translateY(${y * 0.25}px)`;
          copy.style.opacity = String(Math.max(0, 1 - y / (h * 0.75)));
        }
      }
      parallax.forEach((p) => {
        const r = p.getBoundingClientRect();
        p.style.transform = `translateY(${(r.top + r.height / 2 - h / 2) * -Number(p.dataset.parallax)}px) scale(1.08)`;
      });
      if (manifesto) {
        const r = manifesto.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (h * 0.85 - r.top) / (r.height + h * 0.35)));
        const lit = Math.round(p * words.length * 1.05);
        words.forEach((w, i) => w.classList.toggle("lit", i < lit));
      }
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    };

    /* pointer: hero parallax + card tilt (delegated, so filtered cards work too) */
    let tilted: HTMLElement | null = null;
    const resetTilt = () => {
      tilted?.style.setProperty("--rx", "0deg");
      tilted?.style.setProperty("--ry", "0deg");
      tilted = null;
    };
    const onPointer = (e: PointerEvent) => {
      mouseX = e.clientX / window.innerWidth - 0.5;
      mouseY = e.clientY / window.innerHeight - 0.5;
      if (window.scrollY < window.innerHeight) onScroll();
      if (calm) return;
      const card = (e.target as Element | null)?.closest<HTMLElement>(".card, .fleet article, .place-card") ?? null;
      if (card !== tilted) resetTilt();
      if (!card) return;
      tilted = card;
      const r = card.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
      card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
      card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
    onScroll();

    return () => {
      window.clearTimeout(unload);
      io?.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [pathname]);

  return null;
}
