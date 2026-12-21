import type { IconName } from "@/components/site/icons";
import type { Locale } from "./i18n";

/**
 * The three ways to take a tour (owner, 2026-12-21): the main offer is a private car with a guide (the normal tour pages);
 * besides it, on the separate "Tour ghép" page (/join-tours) a guest can join the daily shared tour (tours flagged joinTour
 * in the admin) or book a group tour. The owner wants few choices, so the two places stay apart: no picker on tour pages.
 */
export const TOUR_FORMATS = ["private", "join", "group"] as const;
export type TourFormat = (typeof TOUR_FORMATS)[number];
export const isTourFormat = (v: unknown): v is TourFormat => typeof v === "string" && (TOUR_FORMATS as readonly string[]).includes(v);

type L3 = Record<Locale, string>;
const l = (en: string, vi: string, ko: string): L3 => ({ en, vi, ko });

export const tourFormats: Record<TourFormat, { icon: IconName; name: L3; short: L3; body: L3; points: L3[] }> = {
  private: {
    icon: "car",
    name: l("Private car + guide", "Xe riêng + HDV", "전용 차량 + 가이드"),
    short: l("Just your party", "Chỉ riêng nhóm của quý khách", "우리 일행만"),
    body: l(
      "The car and the driver-guide are yours alone. Pick-up time, stops and pace follow you.",
      "Xe và tài xế kiêm hướng dẫn viên chỉ phục vụ riêng nhóm của quý khách. Giờ đón, điểm dừng và nhịp đi theo ý quý khách.",
      "차량과 드라이버 가이드가 우리 일행만을 위해 움직여요. 픽업 시간, 코스, 속도 모두 자유롭게.",
    ),
    points: [l("Flexible times & stops", "Linh hoạt giờ giấc, điểm dừng", "시간·코스 자유 조정"), l("4 · 7 · 16-seat car", "Xe 4 · 7 · 16 chỗ", "4·7·16인승 차량")],
  },
  join: {
    icon: "calendar",
    name: l("Join-in daily tour", "Tour ghép", "조인 투어"),
    short: l("Shared with other travellers", "Ghép cùng khách lẻ khác", "다른 여행자와 함께"),
    body: l(
      "Join other travellers on a tour bus with a guide, on the fixed programme of the day. Departs daily, from just 1 guest — the easy choice for solo travellers and couples.",
      "Đi cùng các khách lẻ khác trên xe du lịch, có hướng dẫn viên, theo lịch trình cố định của chương trình. Khởi hành hằng ngày, chỉ từ 1 khách — tiết kiệm, tiện cho khách đi một mình hoặc nhóm nhỏ.",
      "다른 여행자들과 함께 투어 차량과 가이드로 정해진 일정을 따라가요. 매일 출발, 1인부터 가능 — 혼자 또는 소규모 여행에 알맞아요.",
    ),
    points: [l("Daily, from 1 guest", "Hằng ngày, từ 1 khách", "매일, 1인부터"), l("Fixed programme", "Lịch trình cố định", "정해진 일정")],
  },
  group: {
    icon: "compass",
    name: l("Group tour", "Tour đoàn", "단체 투어"),
    short: l("Your own group", "Đoàn riêng của quý khách", "우리 단체 전용"),
    body: l(
      "For companies, big families and groups of friends: a vehicle and guide for your whole group, with the route and meals planned to your request.",
      "Dành cho công ty, gia đình đông người, nhóm bạn: xe và hướng dẫn viên riêng cho cả đoàn, lịch trình và bữa ăn thiết kế theo yêu cầu.",
      "회사, 대가족, 친구 모임을 위한 단체 전용 차량과 가이드. 코스와 식사는 요청에 맞춰 짜 드려요.",
    ),
    points: [l("Route made to order", "Lịch trình theo yêu cầu", "맞춤 코스"), l("Quote for your group size", "Báo giá theo số khách", "인원별 견적")],
  },
};

/** Vietnamese label for staff (admin notes, Telegram). */
export const formatLabelVi = (f: TourFormat) => tourFormats[f].name.vi;
