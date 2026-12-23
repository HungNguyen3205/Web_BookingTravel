"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Alert, Button, LinkButton } from "@/components/admin/ui";
import { imgPath } from "@/lib/media-url";
import { setServiceFlag } from "../services/actions";
import { setJoinOrder } from "./actions";

export type JoinItem = {
  id: string;
  name: string;
  duration: string | null;
  active: boolean;
  photo: string;
  vi: string;
  en: string;
  /** a flyer path set (by a migration) before its photo was uploaded to the media library */
  viMissing: boolean;
  enMissing: boolean;
  registrations: number;
  waiting: number;
  upcoming: number;
};

/**
 * The Tour ghép board: the flyers in the order guests see them on the website, show / hide, and the way into each tour.
 * Everything else about a tour (its kind, programme, flyers, photos) is edited in one place: the tour editor ("Sửa tour").
 */
export function JoinBoard({ items }: { items: JoinItem[] }) {
  const [list, setList] = useState(items);
  const [prevItems, setPrevItems] = useState(items);
  if (prevItems !== items) {
    // a server refresh after a save brings the new rows
    setPrevItems(items);
    setList(items);
  }
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (job: () => Promise<{ ok?: boolean; message?: string }>, done?: string) =>
    startTransition(async () => {
      setNotice(null);
      const res = await job();
      setNotice(res.ok ? { ok: true, text: done ?? res.message ?? "Đã lưu." } : { ok: false, text: res.message ?? "Không lưu được, vui lòng thử lại." });
    });

  function move(i: number, by: number) {
    const next = [...list];
    const [x] = next.splice(i, 1);
    next.splice(i + by, 0, x);
    setList(next);
    run(() => setJoinOrder(next.map((t) => t.id)));
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-2xl border border-line bg-white/70 px-4 py-3 text-sm text-muted">
        Thứ tự dưới đây là thứ tự ảnh trên trang Tour ghép của website — dùng ↑↓ để đổi. Muốn sửa lịch trình, ảnh lịch trình hay chuyển tour sang loại khác, bấm{" "}
        <b>Sửa tour</b>. Muốn thêm tour ghép: bấm <b>+ Tạo tour ghép mới</b>, hoặc mở một tour có sẵn và chọn loại <b>Tour ghép</b> ở bước 1.
      </p>

      {notice && <Alert tone={notice.ok ? "green" : "red"}>{notice.text}</Alert>}

      {list.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-line px-6 py-12 text-center text-muted">
          <b className="block text-base text-ink">Chưa có tour ghép nào</b>
          <Link href="/admin/services/new?join=1" className="mt-2 inline-block font-medium text-ink underline underline-offset-2">
            + Tạo tour ghép mới
          </Link>
        </div>
      ) : (
        <ol className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((t, i) => {
            const flyer = [t.vi && !t.viMissing ? t.vi : "", t.en && !t.enMissing ? t.en : ""].find(Boolean);
            const flyerState = !t.vi && !t.en ? "Chưa có ảnh lịch trình" : (t.vi && t.viMissing) || (t.en && t.enMissing) ? "Ảnh lịch trình chưa tải lên kho" : null;
            return (
              <li key={t.id} className={`adm-rise flex overflow-hidden rounded-3xl border border-line bg-paper shadow-[0_18px_40px_-30px_rgba(11,30,58,.45)] ${t.active ? "" : "opacity-70"}`}>
                <div className="relative w-32 shrink-0 bg-black/5 sm:w-40">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img src={imgPath(flyer || t.photo)} alt="" className="h-full w-full object-cover object-top" loading="lazy" />
                  <span className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-night text-sm font-semibold text-gold-light">{i + 1}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
                  <h3 className="font-serif text-lg font-semibold leading-tight text-ink">
                    <Link href={`/admin/services/${t.id}`}>{t.name}</Link>
                  </h3>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted">
                    {t.duration && <span>{t.duration}</span>}
                    <span className={t.active ? "text-emerald-700" : "text-rose-700"}>{t.active ? "● Đang hiển thị" : "● Đang ẩn"}</span>
                  </p>
                  <p className="text-sm text-ink">
                    {t.registrations} lượt đặt · {t.upcoming} sắp đi
                    {t.waiting > 0 && <b className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">{t.waiting} chờ gọi lại</b>}
                  </p>
                  {flyerState && <p className="text-xs text-amber-700">⚠ {flyerState} — thêm ở “Sửa tour”, bước 3.</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                    <LinkButton href={`/admin/services/${t.id}`} className="min-h-9 px-3">
                      Sửa tour
                    </LinkButton>
                    <LinkButton href={`/admin/bookings?service=${t.id}`} variant="secondary" className="min-h-9 px-3">
                      Khách đặt
                    </LinkButton>
                    <Button
                      type="button"
                      variant="ghost"
                      className="min-h-9 px-3"
                      disabled={pending}
                      onClick={() => run(() => setServiceFlag(t.id, "active", !t.active), t.active ? `Đã ẩn “${t.name}” khỏi website.` : `“${t.name}” đã hiển thị lại.`)}
                    >
                      {t.active ? "Ẩn" : "Hiện lại"}
                    </Button>
                    <span className="ml-auto flex">
                      <Button type="button" variant="ghost" className="min-h-9 px-2" disabled={i === 0 || pending} onClick={() => move(i, -1)} aria-label="Đưa lên trước">
                        ↑
                      </Button>
                      <Button type="button" variant="ghost" className="min-h-9 px-2" disabled={i === list.length - 1 || pending} onClick={() => move(i, 1)} aria-label="Đưa ra sau">
                        ↓
                      </Button>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
