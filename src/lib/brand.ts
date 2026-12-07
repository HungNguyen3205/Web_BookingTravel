import { translator, type Locale } from "./i18n";
import { YEARS_EXPERIENCE } from "./market";

/** The four promises shown on the home page and the about page: [title, body]. */
export function brandPromises(locale: Locale): [string, string][] {
  const t = translator(locale);
  return [
    [t("Private journeys", "Hành trình riêng", "프라이빗 여행"), t("No joining other tourists — just you and yours.", "Không ghép đoàn — chỉ quý khách và người thân.", "다른 여행객과 합류 없이, 오직 당신과 일행만.")],
    [t("Driver = local guide", "Tài xế kiêm hướng dẫn viên", "기사님이 곧 가이드"), t(`English-speaking driver-guides led by Mr. Lam, ${YEARS_EXPERIENCE}+ years on these roads.`, `Đội tài xế kiêm HDV giao tiếp tiếng Anh do anh Lâm dẫn dắt, hơn ${YEARS_EXPERIENCE} năm kinh nghiệm.`, `람 팀장이 이끄는 영어 소통 드라이버 가이드, ${YEARS_EXPERIENCE}년+ 경력.`)],
    [t("No forced shopping", "Không ép mua sắm", "쇼핑 강요 없음"), t("Your time is for the places and food you choose.", "Thời gian dành cho điểm đến và món ăn quý khách chọn.", "원하는 장소와 음식에만 시간을 쓰세요.")],
    [t("Pay on the last day", "Thanh toán ngày cuối", "마지막 날 결제"), t("No deposit. Your quote states clearly what is included.", "Không đặt cọc. Báo giá ghi rõ những gì đã bao gồm.", "선금 없음. 포함 사항은 견적서에 분명히 적어 드려요.")],
  ];
}
