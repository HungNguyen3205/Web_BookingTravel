import { translator, type Locale } from "@/lib/i18n";

/** Common questions — answers state only what the business actually offers. */
export function faqItems(locale: Locale): [string, string][] {
  const t = translator(locale);
  return [
    [
      t("Do I need to pay a deposit?", "Có cần đặt cọc không?", "예약금(선금)이 있나요?"),
      t("No. There is no deposit — you pay on the last day of your trip.", "Không. Bạn không cần đặt cọc — thanh toán vào ngày cuối của chuyến đi.", "없어요. 선금 없이 여행 마지막 날에 결제하시면 됩니다."),
    ],
    [
      t("Is the tour really private?", "Tour có thật sự đi riêng không?", "정말 단독 투어인가요?"),
      t(
        "Yes, when you choose private car + guide: the car and driver are only for your group — never shared. Travelling solo or on a budget? You can choose a join-in daily tour instead, shared with other guests.",
        "Có, khi quý khách chọn Xe riêng + HDV: xe và tài xế chỉ phục vụ nhóm của quý khách, không ghép khách khác. Nếu đi một mình hoặc muốn tiết kiệm, quý khách có thể chọn tour ghép hằng ngày, đi cùng các khách lẻ khác.",
        "네, 전용 차량 + 가이드를 선택하시면 차량과 기사님은 우리 일행만을 위해 운행해요. 혼자 여행하거나 비용을 아끼고 싶다면 다른 여행자와 함께하는 조인 투어를 선택할 수 있어요.",
      ),
    ],
    [
      t("What language does the driver speak?", "Tài xế nói được tiếng gì?", "기사님은 어떤 언어로 소통하나요?"),
      t(
        "Our drivers speak English. You can also message us in your own language — we use translation tools to make sure nothing gets lost.",
        "Tài xế giao tiếp bằng tiếng Việt và tiếng Anh.",
        "기사님은 영어로 소통해요. 문의는 한국어로 보내셔도 괜찮아요 — 번역앱을 사용해 꼼꼼히 확인하고 답변드립니다.",
      ),
    ],
    [
      t("Can we change the plan during the trip?", "Có thể đổi lịch trình giữa chừng không?", "여행 중에 일정을 바꿀 수 있나요?"),
      t("Of course. Schedules are flexible — stay longer where you love it, skip what you don't.", "Được. Lịch trình linh hoạt — thích đâu ở lâu, không thích thì bỏ qua.", "물론이에요. 마음에 드는 곳은 더 오래, 아닌 곳은 건너뛰어도 돼요."),
    ],
    [
      t("How do I get a price?", "Làm sao để biết giá?", "가격은 어떻게 알 수 있나요?"),
      t(
        "Send the booking form or message us with your dates, number of guests and ideas. We reply with a personal itinerary and price.",
        "Gửi form đặt xe hoặc nhắn cho chúng tôi ngày đi, số khách và mong muốn. Bạn sẽ nhận lịch trình và giá riêng.",
        "예약 폼이나 메시지로 날짜, 인원, 원하는 일정을 알려주세요. 맞춤 일정과 견적을 보내드립니다.",
      ),
    ],
    [
      t("What is included in the price?", "Giá đã bao gồm những gì?", "견적에는 무엇이 포함되나요?"),
      t(
        "It depends on the trip. Your quote lists clearly what is and isn't included before you confirm anything.",
        "Tuỳ chuyến đi. Báo giá ghi rõ những gì đã và chưa bao gồm trước khi bạn xác nhận.",
        "여행마다 달라요. 확정 전에 포함·불포함 사항을 견적서에 분명히 적어 드립니다.",
      ),
    ],
    [
      t("Which cars do you have?", "Có những loại xe nào?", "어떤 차량이 있나요?"),
      t("4-seat sedans, 7-seat SUVs/MPVs and 16-seat minivans.", "Xe 4 chỗ, 7 chỗ và 16 chỗ.", "4인승 세단, 7인승 SUV/MPV, 16인승 미니밴이 있어요."),
    ],
  ];
}

export function Faq({ locale }: { locale: Locale }) {
  const items = faqItems(locale);
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <details key={i} className="reveal">
          <summary>
            <span>{q}</span>
            <i aria-hidden="true" />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
