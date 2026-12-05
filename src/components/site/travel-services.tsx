import { translator, type Locale } from "@/lib/i18n";
import { SectionHead } from "./blocks";
import { Icon } from "./icons";

type Props = {
  locale: Locale;
  whatsapp: string;
  zalo: string;
};

type ServiceCard = {
  number: string;
  title: string;
  body: string;
  cta: string;
  book?: string;
  span: "half" | "third";
};

export function TravelServices({ locale, whatsapp, zalo }: Props) {
  const t = translator(locale);
  const consultBase = locale === "vi" ? zalo : whatsapp;
  const isWhatsapp = locale !== "vi";

  const services: ServiceCard[] = [
    {
      number: "01",
      title: t("Private cars & airport transfers", "Xe riêng & đưa đón sân bay", "전용 차량 & 공항 픽업"),
      body: t(
        "Modern 4, 7 and 16-seat vehicles matched to your group size and luggage, with direct Da Nang airport and hotel transfers.",
        "Xe riêng 4, 7 và 16 chỗ xác nhận phù hợp theo số khách và hành lý, đón tiễn tận nơi sân bay Đà Nẵng và khách sạn.",
        "인원과 수하물에 맞춘 4·7·16인승 전용 차량으로 다낭 공항과 호텔 간 편안한 이동을 지원합니다.",
      ),
      cta: t("Request car quote", "Đặt xe riêng", "차량 견적 요청"),
      book: "airport",
      span: "half",
    },
    {
      number: "02",
      title: t("Tailor-made private tours", "Tour thiết kế theo yêu cầu", "맞춤 프라이빗 투어"),
      body: t(
        "Flexible private itineraries across Da Nang, Hoi An and Hue shaped around your pace, interests and preferred schedule.",
        "Lịch trình riêng tại Đà Nẵng, Hội An và Huế được thiết kế linh hoạt theo sở thích, nhịp đi và thời gian của nhóm bạn.",
        "다낭, 호이안, 후에 전역을 취향과 일정에 맞춰 자유롭게 구성하는 단독 맞춤 투어.",
      ),
      cta: t("Design my route", "Thiết kế lịch trình", "맞춤 일정 요청"),
      book: "custom",
      span: "half",
    },
    {
      number: "03",
      title: t("Multilingual guides", "Hướng dẫn viên các ngôn ngữ", "다국어 가이드"),
      body: t(
        "English-speaking driver-guides as standard, plus assistance arranging guides in other preferred languages subject to availability.",
        "Tài xế kiêm HDV giao tiếp tiếng Anh, đồng thời hỗ trợ tư vấn bố trí HDV các ngôn ngữ khác theo nhu cầu và khả năng phục vụ.",
        "영어 소통 드라이버 가이드 기본 제공 및 희망 언어 가이드 배정 가능 여부를 확인해 드립니다.",
      ),
      cta: t("Ask availability", "Tư vấn HDV", "가이드 문의"),
      span: "third",
    },
    {
      number: "04",
      title: t("Attraction ticket support", "Hỗ trợ đặt vé tham quan", "관광지 티켓 예약 지원"),
      body: t(
        "Consultation and booking assistance for Ba Na Hills cable car, cultural shows and attraction tickets, confirmed clearly in your quote.",
        "Tư vấn và hỗ trợ đặt vé cáp treo Bà Nà Hills, show diễn và các điểm tham quan; chi phí xác nhận rõ trong báo giá.",
        "바나힐 케이블카, 공연 및 주요 관광지 티켓 예약을 도와드리며 조건은 견적에서 투명하게 안내합니다.",
      ),
      cta: t("Ask about tickets", "Hỏi về vé", "티켓 문의"),
      span: "third",
    },
    {
      number: "05",
      title: t("Hotel & resort booking support", "Hỗ trợ đặt phòng khách sạn", "호텔 · 리조트 예약 지원"),
      body: t(
        "Help finding and arranging a comfortable hotel base in Da Nang or Hoi An suited to your style, subject to room availability and quote.",
        "Tư vấn lựa chọn và hỗ trợ đặt phòng khách sạn, resort tại Đà Nẵng hoặc Hội An phù hợp nhu cầu; xác nhận riêng theo báo giá.",
        "여행 스타일에 맞는 다낭·호이안 숙소 추천과 예약을 지원하며 객실 가능 여부에 따라 개별 확정합니다.",
      ),
      cta: t("Ask about stays", "Tư vấn lưu trú", "숙소 문의"),
      span: "third",
    },
    {
      number: "06",
      title: t("Flight & train ticket support", "Hỗ trợ đặt vé máy bay & tàu lửa", "항공권 · 기차표 예약 지원"),
      body: t(
        "Practical assistance with domestic flights and scenic rail tickets to connect Central Vietnam smoothly with the rest of your trip.",
        "Hỗ trợ tư vấn và đặt vé máy bay nội địa, tàu lửa giúp kết nối chặng miền Trung thuận tiện với lịch trình của bạn.",
        "베트남 국내선 항공편과 기차표 예약을 지원해 중부 여정을 매끄럽게 연결해 드립니다.",
      ),
      cta: t("Ask about connections", "Tư vấn nối chuyến", "교통편 문의"),
      span: "half",
    },
    {
      number: "07",
      title: t("Visa extension assistance", "Hỗ trợ gia hạn visa", "비자 연장 상담 지원"),
      body: t(
        "Reach out to discuss your travel situation; our team advises on available consultation and support scope case by case.",
        "Tiếp nhận nhu cầu và tư vấn phạm vi hỗ trợ phù hợp theo từng trường hợp cụ thể, không cam kết điều kiện chưa xác nhận.",
        "개별 체류 상황에 맞는 상담 및 지원 가능 범위를 담당자가 안내해 드립니다.",
      ),
      cta: t("Consult our team", "Nhận tư vấn", "상담 문의"),
      span: "half",
    },
  ];

  return (
    <section className="section travel-services" id="services">
      <SectionHead
        eyebrow={t("THOUGHTFULLY ARRANGED", "DỊCH VỤ BỔ SUNG & ĐỒNG HÀNH", "세심한 여행 지원")}
        title={
          <>
            {t("More than a journey.", "Hơn cả một chuyến đi.", "여행, 그 이상의 동행.")}{" "}
            <em>{t("We take care.", "Luôn có đội ngũ hỗ trợ.", "함께 준비합니다.")}</em>
          </>
        }
        aside={
          <p className="muted">
            {t(
              "All additional services are arranged on a consultation basis — availability, terms and pricing are confirmed clearly before you book.",
              "Các dịch vụ bổ sung được tư vấn và xác nhận riêng theo nhu cầu thực tế — điều kiện và chi phí luôn rõ ràng trước khi bạn chốt.",
              "모든 추가 서비스는 상담을 통해 진행되며 가능 여부, 조건 및 비용을 확정 전에 명확히 안내해 드립니다.",
            )}
          </p>
        }
      />
      <div className="travel-service-grid">
        {services.map((item) => {
          const message = `${item.title}\n${t(
            "Hello Mr. Lam, I would like advice about this service.",
            "Xin chào anh Lâm, tôi muốn được tư vấn về dịch vụ này.",
            "안녕하세요 람 기사님, 이 서비스에 대해 상담받고 싶습니다.",
          )}`;
          if (item.book) {
            return (
              <button
                key={item.number}
                type="button"
                className={`travel-service-card span-${item.span}`}
                data-book={item.book}
              >
                <span className="travel-service-number">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <span className="travel-service-more">
                  {item.cta} <Icon name="arrow" />
                </span>
              </button>
            );
          }
          return (
            <a
              key={item.number}
              className={`travel-service-card span-${item.span}`}
              href={isWhatsapp ? `${consultBase}?text=${encodeURIComponent(message)}` : consultBase}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="travel-service-number">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <span className="travel-service-more">
                {item.cta} <Icon name="arrow" />
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
