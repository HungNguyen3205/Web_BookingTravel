import { translator, type Locale } from "@/lib/i18n";
import { SectionHead } from "./blocks";
import { Icon } from "./icons";

export function TravelServices({ locale, whatsapp }: { locale: Locale; whatsapp: string }) {
  const t = translator(locale);
  const services = [
    ["01", t("Multilingual guides", "Hướng dẫn viên đa ngôn ngữ", "다국어 가이드"), t("Request a guide in your preferred language, confirmed by our team.", "Tư vấn và bố trí HDV theo ngôn ngữ mong muốn, tùy khả năng phục vụ.", "희망 언어 가이드를 요청하시면 가능 여부를 확인해 드립니다.")],
    ["02", t("Attraction tickets", "Vé tham quan & trải nghiệm", "관광지 & 체험 티켓"), t("Support with attraction and experience bookings for your itinerary.", "Hỗ trợ đặt vé các điểm tham quan và trải nghiệm trong hành trình.", "여행 일정에 맞는 관광지와 체험 티켓 예약을 도와드립니다.")],
    ["03", t("Hotels & resorts", "Khách sạn & nghỉ dưỡng", "호텔 & 리조트"), t("Help finding and booking a stay that suits your travel style.", "Tư vấn và hỗ trợ đặt phòng phù hợp với phong cách chuyến đi.", "여행 스타일에 맞는 숙소 선택과 예약을 도와드립니다.")],
    ["04", t("Flights & rail journeys", "Vé máy bay & tàu lửa", "항공 & 기차표"), t("Connect your journey with flight and train booking assistance.", "Hỗ trợ đặt vé máy bay, tàu lửa để nối tiếp chuyến đi thuận tiện.", "편리한 이동을 위한 항공편과 기차표 예약 지원.")],
    ["05", t("Visa extension assistance", "Hỗ trợ gia hạn visa", "비자 연장 지원"), t("Contact our team to discuss the assistance available for your case.", "Tiếp nhận nhu cầu và tư vấn phạm vi hỗ trợ theo từng trường hợp.", "상황에 맞는 지원 범위는 담당자에게 문의해 주세요.")],
    ["06", t("Travel, your way", "Một hành trình theo ý bạn", "취향대로 떠나는 여행"), t("Coordinate your car, guide, experiences and stays with one local team.", "Kết nối xe, HDV, trải nghiệm và lưu trú cùng một đội ngũ địa phương.", "차량, 가이드, 체험과 숙박을 현지 팀과 함께 계획하세요.")],
  ];
  return (
    <section className="section travel-services" id="services">
      <SectionHead eyebrow={t("THOUGHTFULLY ARRANGED", "CHU ĐÁO TRONG TỪNG CHI TIẾT", "세심한 여행 준비")}
        title={<>{t("More than a journey.", "Hơn cả một chuyến đi.", "여행, 그 이상의 경험.")} <em>{t("We take care.", "Luôn có người đồng hành.", "함께 준비합니다.")}</em></>}
        aside={<p className="muted">{t("Your plans, brought together by a local team. Each service is confirmed individually.", "Từ lúc lên kế hoạch đến khi trở về. Từng dịch vụ được tư vấn và xác nhận riêng theo nhu cầu.", "계획부터 귀가까지. 서비스별 가능 여부와 조건을 개별 안내해 드립니다.")}</p>} />
      <div className="travel-service-grid">
        {services.map(([number, title, body]) => (
          <a key={number} className="travel-service-card" href={`${whatsapp}?text=${encodeURIComponent(`${title}\n${t("Hello, I would like some advice about this service.", "Xin chào, tôi muốn được tư vấn về dịch vụ này.", "안녕하세요. 이 서비스에 대해 상담받고 싶습니다.")}`)}`} target="_blank" rel="noopener noreferrer">
            <span className="travel-service-number">{number}</span><h3>{title}</h3><p>{body}</p><span className="travel-service-more">{t("Talk to our team", "Nhận tư vấn", "상담 문의")} <Icon name="arrow" /></span>
          </a>
        ))}
      </div>
    </section>
  );
}
