"use client";

import { useEffect, useRef, useState } from "react";
import type { GuideView } from "@/lib/guides";
import { translator, type Locale } from "@/lib/i18n";
import { GuidePhoto } from "./photo";

/**
 * The scroll journey of a destination: a full-screen picture stays pinned while the stops scroll past;
 * each time a stop reaches the middle of the screen its photo fades in (slow zoom) and the rail moves on.
 * Every photo (with its alt text) and every text is in the HTML from the start — search engines and
 * no-JS visitors get the whole story; the script only switches which photo is shown.
 */
export function GuideStory({ locale, spots }: { locale: Locale; spots: GuideView["spots"] }) {
  const t = translator(locale);
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [spots.length]);

  const jump = (i: number) => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" });
  const total = String(spots.length).padStart(2, "0");

  return (
    <div className="gst" data-immersive>
      <div className="gst-stage">
        {spots.map((s, i) => (
          <figure key={s.id} className={`gst-frame${i === active ? " is-on" : ""}${i < active ? " is-past" : ""}`}>
            {s.photo && <GuidePhoto photo={s.photo} sizes="100vw" className="gst-img" eager={i === 0} />}
          </figure>
        ))}
        <span className="gst-veil" aria-hidden="true" />
        <span className="gst-bignum" key={active} aria-hidden="true">
          {String(active + 1).padStart(2, "0")}
        </span>
        {spots[active]?.photo?.credit && <small className="gst-credit">© {spots[active].photo!.credit}</small>}
        <nav className="gst-rail" aria-label={t("Stops on this journey", "Các điểm trên hành trình", "여정의 명소")}>
          <span className="gst-rail-line">
            <span style={{ transform: `scaleY(${spots.length > 1 ? active / (spots.length - 1) : 1})` }} />
          </span>
          {spots.map((s, i) => (
            <button key={s.id} type="button" className={i === active ? "is-on" : i < active ? "is-past" : undefined} onClick={() => jump(i)} aria-current={i === active ? "step" : undefined}>
              <i />
              <span>{s.name}</span>
            </button>
          ))}
        </nav>
      </div>


      <ol className="gst-steps">
        {spots.map((s, i) => (
          <li
            key={s.id}
            id={`stop-${i + 1}`}
            data-index={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={`gst-step${i === active ? " is-on" : ""}`}
          >
            <article className="gst-card">
              <p className="gst-count">
                <b>{String(i + 1).padStart(2, "0")}</b> / {total}
              </p>
              {s.kicker && <p className="gst-kicker">{s.kicker}</p>}
              <h2 className="gst-name">{s.name}</h2>
              <p className="gst-body">{s.body}</p>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
