import type { IconName } from "@/components/site/icons";
import type { L3 } from "./destinations";
import { YEARS_EXPERIENCE } from "./market";
import { tourDetails } from "./tour-details";
import { serviceNav, type ServiceSlug } from "./service-nav";
import type { TourCategory } from "./tour-categories";

/**
 * One page per service in the header's "Services" menu. Every sentence reuses something the site already states
 * (FAQ, tour details, home tiles, about section, booking rules) — nothing here adds a new promise or a price.
 */
const text = (en: string, vi: string, ko: string): L3 => ({ en, vi, ko });

export { isServiceSlug, SERVICE_SLUGS, type ServiceSlug } from "./service-nav";

type Item = { icon: IconName; title: L3; body: L3 };
type Step = { name: L3; text: L3 };

export type ServicePage = {
  slug: ServiceSlug;
  icon: IconName;
  name: L3;
  short: L3;
  kicker: L3;
  script: L3;
  title: L3;
  em: L3;
  lead: L3;
  /** hero collage: first is the large photo */
  photos: [string, string, string];
  highlights: Item[];
  steps: Step[];
  bestFor: L3[];
  /** tours shown at the end: a catalogue category, or specific tour ids */
  related: { cat?: TourCategory; ids?: string[] };
  /** pre-selects the matching product in the consult form */
  consultTour?: string;
};

const NO_DEPOSIT: Item = {
  icon: "wallet",
  title: text("No deposit", "Không đặt cọc", "선금 없음"),
  body: text("You pay on the last day of your trip.", "Quý khách thanh toán vào ngày cuối của chuyến đi.", "여행 마지막 날에 결제하시면 됩니다."),
};
const PRIVATE: Item = {
  icon: "shield",
  title: text("Truly private", "Đi riêng thật sự", "완전한 단독 이용"),
  body: text("The car and driver are only for your group — never shared with other travellers.", "Xe và tài xế chỉ phục vụ nhóm của quý khách — không bao giờ ghép khách khác.", "차량과 기사님은 우리 일행만을 위해 운행하며 다른 여행객과 합류하지 않아요."),
};
const FLEXIBLE: Item = {
  icon: "route",
  title: text("Change plans freely", "Đổi lịch trình tự do", "자유로운 일정 변경"),
  body: text("Stay longer where you love it, skip what you don't.", "Thích đâu ở lâu, không thích thì bỏ qua.", "마음에 드는 곳은 더 오래, 아닌 곳은 건너뛰어도 돼요."),
};

const stepsOf = (id: string): Step[] => (tourDetails[id]?.stops ?? []).map((s) => ({ name: s.name, text: s.text }));
const bestForOf = (id: string): L3[] => tourDetails[id]?.bestFor ?? [];

export const servicePages: Record<ServiceSlug, ServicePage> = {
  "private-car": {
    slug: "private-car",
    ...serviceNav["private-car"],
    kicker: text("Private car · with driver", "Xe riêng · kèm tài xế", "전용 차량 · 기사 포함"),
    script: text("The road is yours", "Con đường là của bạn", "길은 당신의 것"),
    title: text("Private car hire,", "Thuê xe riêng,", "전용 차량,"),
    em: text("at your own pace", "đi theo nhịp của bạn", "나만의 속도로"),
    lead: tourDetails["private-car"].overview,
    photos: ["gallery/g031.webp", "gallery/g017.webp", "gallery/g033.webp"],
    highlights: [
      PRIVATE,
      {
        icon: "car",
        title: text("Modern 4 · 7 · 16-seat cars", "Xe đời mới 4 · 7 · 16 chỗ", "최신 4·7·16인승 차량"),
        body: text("Spotless, air-conditioned vehicles matched to your group and luggage.", "Xe sạch sẽ, máy lạnh mát, chọn theo số khách và hành lý.", "인원과 짐에 맞춘 깔끔하고 시원한 차량."),
      },
      FLEXIBLE,
      NO_DEPOSIT,
    ],
    steps: stepsOf("private-car"),
    bestFor: bestForOf("private-car"),
    related: { cat: "transfer" },
    consultTour: "private-car",
  },
  "airport-transfer": {
    slug: "airport-transfer",
    ...serviceNav["airport-transfer"],
    kicker: text("Da Nang Airport · DAD", "Sân bay Đà Nẵng · DAD", "다낭 공항 · DAD"),
    script: text("Welcome to Da Nang", "Chào mừng đến Đà Nẵng", "다낭에 오신 것을 환영해요"),
    title: text("Airport transfers", "Đưa đón sân bay", "공항 픽업·샌딩"),
    em: text("at any flight time", "mọi giờ bay", "어떤 시간에도"),
    lead: tourDetails.airport.overview,
    photos: ["gallery/g032.webp", "gallery/g029.webp", "gallery/g030.webp"],
    highlights: [
      {
        icon: "plane",
        title: text("Meet & greet, any flight time", "Đón tận sảnh, mọi giờ bay", "모든 항공편 시간에 마중"),
        body: text("Early morning or late at night, your driver is waiting at Da Nang Airport.", "Chuyến bay sớm hay muộn, tài xế luôn chờ quý khách tại sân bay Đà Nẵng.", "이른 아침이든 늦은 밤이든 다낭 공항에서 기사님이 기다려요."),
      },
      {
        icon: "hotel",
        title: text("Straight to your hotel", "Đưa thẳng về khách sạn", "호텔까지 바로"),
        body: text("Direct to your hotel in Da Nang, Hoi An or elsewhere in the region.", "Đi thẳng về khách sạn ở Đà Nẵng, Hội An hay các nơi khác trong khu vực.", "다낭, 호이안 등 지역 내 호텔까지 바로 모셔요."),
      },
      {
        icon: "car",
        title: text("A car for your luggage", "Xe vừa người, vừa hành lý", "짐에 맞는 차량"),
        body: text("Choose a 4, 7 or 16-seat car to fit your group and suitcases.", "Chọn xe 4, 7 hoặc 16 chỗ phù hợp số người và vali.", "인원과 짐에 맞춰 4·7·16인승을 선택하세요."),
      },
      NO_DEPOSIT,
    ],
    steps: stepsOf("airport"),
    bestFor: bestForOf("airport"),
    related: { cat: "transfer" },
    consultTour: "airport",
  },
  "driver-guide": {
    slug: "driver-guide",
    ...serviceNav["driver-guide"],
    kicker: text("Led by Mr. Lam", "Đội ngũ do anh Lâm dẫn dắt", "람 팀장이 이끄는 팀"),
    script: text("One person, two roles", "Một người, hai vai trò", "한 사람, 두 가지 역할"),
    title: text("Your driver is", "Tài xế cũng là", "기사님이 곧"),
    em: text("your local guide", "hướng dẫn viên của bạn", "현지 가이드"),
    lead: text(
      `Mr. Lam leads a team of English-speaking driver-guides with more than ${YEARS_EXPERIENCE} years of experience across Da Nang, Hoi An and Hue. No need to hire a driver and a guide separately — we drive you safely, share the stories behind each place, suggest authentic food and help with hotels and tickets.`,
      `Anh Lâm là Team Leader của đội ngũ tài xế kiêm hướng dẫn viên giao tiếp tiếng Anh, hơn ${YEARS_EXPERIENCE} năm kinh nghiệm khắp Đà Nẵng, Hội An và Huế. Quý khách không cần thuê riêng tài xế và HDV — chúng tôi vừa lái xe an toàn, vừa kể câu chuyện từng điểm đến, gợi ý quán ăn bản địa và hỗ trợ đặt khách sạn, vé tham quan.`,
      `람 팀장은 다낭, 호이안, 후에에서 ${YEARS_EXPERIENCE}년 이상 경력을 쌓은 영어 소통 드라이버 가이드 팀을 이끌고 있어요. 기사와 가이드를 따로 구할 필요 없이 안전 운전, 현지 이야기, 맛집 추천, 호텔·티켓 지원까지 함께합니다.`,
    ),
    photos: ["gallery/g015.webp", "gallery/g041.webp", "gallery/g045.webp"],
    highlights: [
      {
        icon: "chat",
        title: text("English-speaking", "Giao tiếp tiếng Anh", "영어로 소통"),
        body: text("Message us in your own language too — we use translation tools so nothing gets lost.", "Tài xế giao tiếp bằng tiếng Việt và tiếng Anh.", "문의는 한국어로 보내셔도 괜찮아요 — 번역앱으로 꼼꼼히 확인해요."),
      },
      {
        icon: "map",
        title: text(`${YEARS_EXPERIENCE}+ years on these roads`, `Hơn ${YEARS_EXPERIENCE} năm trên những cung đường này`, `${YEARS_EXPERIENCE}년+ 현지 경력`),
        body: text("Da Nang, Hoi An and Hue — known by heart.", "Đà Nẵng, Hội An và Huế — thuộc từng con đường.", "다낭, 호이안, 후에의 길을 훤히 알아요."),
      },
      {
        icon: "sun",
        title: text("No forced shopping", "Không ép mua sắm", "쇼핑 강요 없음"),
        body: text("Your time is for the places and food you choose.", "Thời gian dành cho điểm đến và món ăn quý khách chọn.", "원하는 장소와 음식에만 시간을 쓰세요."),
      },
      FLEXIBLE,
    ],
    steps: [
      { name: text("Tell us what you love", "Kể chúng tôi nghe mong muốn", "원하는 여행 알려 주기"), text: text("Your dates, group size and the places or food you are curious about.", "Ngày đi, số người và những nơi, món ăn quý khách muốn thử.", "날짜, 인원, 궁금한 장소와 음식을 알려 주세요.") },
      { name: text("Receive your itinerary & quote", "Nhận lịch trình & báo giá", "일정 · 견적 받기"), text: text("A personal plan with a clear list of what is included.", "Lịch trình riêng, ghi rõ những gì đã bao gồm.", "포함 사항이 분명한 맞춤 일정을 보내 드려요.") },
      { name: text("Pick-up at your hotel", "Đón tận khách sạn", "호텔 픽업"), text: text("Your driver-guide collects you directly from your hotel.", "Tài xế kiêm hướng dẫn viên đón quý khách ngay tại khách sạn.", "드라이버 가이드가 호텔에서 바로 픽업해요.") },
      { name: text("Travel at your pace", "Đi theo nhịp của bạn", "내 속도대로 여행"), text: text("Stories, food stops and photo breaks where you want them. Pay on the last day.", "Câu chuyện, quán ngon và điểm dừng theo ý quý khách. Thanh toán ngày cuối.", "원하는 곳에서 이야기와 맛집, 쉬는 시간을. 결제는 마지막 날."), },
    ],
    bestFor: [text("Couples", "Cặp đôi", "커플"), text("Families", "Gia đình", "가족"), text("Friends & small groups", "Bạn bè & nhóm nhỏ", "친구 & 소규모 그룹")],
    related: { ids: ["countryside", "jeep-hue", "6-day", "5-day", "4-day", "2-day"] },
  },
  "tickets-hotels": {
    slug: "tickets-hotels",
    ...serviceNav["tickets-hotels"],
    kicker: text("Optional assistance", "Hỗ trợ theo yêu cầu", "요청 시 지원"),
    script: text("Leave the details to us", "Phần còn lại để chúng tôi lo", "나머지는 저희가 준비할게요"),
    title: text("Attraction tickets", "Vé tham quan", "관광지 티켓"),
    em: text("& hotels", "& khách sạn", "& 호텔"),
    lead: text(
      "Optional personal assistance with preferred hotels, attraction tickets and local experiences. Stay at one hotel in Da Nang and enjoy daily private excursions without changing rooms. Hotels, tickets and experiences are arranged and quoted separately, according to your request.",
      "Hỗ trợ tư vấn đặt phòng khách sạn, vé tham quan và các trải nghiệm địa phương theo yêu cầu. Lưu trú cố định tại một khách sạn yêu thích ở Đà Nẵng và đi tham quan riêng mỗi ngày mà không cần đổi phòng. Việc đặt phòng, vé và trải nghiệm được tư vấn, báo giá riêng theo nhu cầu.",
      "선호 호텔, 관광지 티켓, 현지 체험 예약을 원하시면 도와드려요. 다낭 호텔 한 곳에 머물며 숙소를 옮기지 않고 매일 단독 여행을 즐기세요. 호텔, 티켓, 체험은 요청에 따라 별도로 상담하고 견적을 안내합니다.",
    ),
    photos: ["gallery/g018.webp", "gallery/g007.webp", "gallery/g054.webp"],
    highlights: [
      {
        icon: "ticket",
        title: text("Attraction tickets", "Vé tham quan", "관광지 티켓"),
        body: text("Ba Na Hills, Hue Imperial City, boat rides and more, booked alongside your route.", "Bà Nà Hills, Đại Nội Huế, các chuyến thuyền… đặt cùng lộ trình của quý khách.", "바나힐, 후에 왕궁, 보트 체험 등을 일정과 함께 예약해요."),
      },
      {
        icon: "hotel",
        title: text("One hotel, many journeys", "Một khách sạn, nhiều hành trình", "호텔 한 곳, 여러 여정"),
        body: text("Stay in one preferred Da Nang hotel and come back each evening — no packing every day.", "Ở một khách sạn yêu thích tại Đà Nẵng, tối về nghỉ — không phải xếp vali mỗi ngày.", "다낭 호텔 한 곳에 머물며 매일 저녁 돌아와요 — 매일 짐 쌀 필요 없어요."),
      },
      {
        icon: "check",
        title: text("Clear, separate quote", "Báo giá riêng, rõ ràng", "분명한 별도 견적"),
        body: text("Your quote states what is and isn't included before you confirm.", "Báo giá ghi rõ những gì đã và chưa bao gồm trước khi quý khách xác nhận.", "확정 전에 포함·불포함 사항을 견적서에 분명히 적어 드려요."),
      },
      NO_DEPOSIT,
    ],
    steps: [
      { name: text("Share your dates & wishes", "Gửi ngày đi & mong muốn", "날짜 · 희망 사항 전달"), text: text("Tell us where you'd like to stay and what you'd like to see.", "Cho chúng tôi biết quý khách muốn ở đâu và tham quan những gì.", "머물고 싶은 곳과 보고 싶은 곳을 알려 주세요.") },
      { name: text("We suggest & quote", "Chúng tôi tư vấn & báo giá", "추천 · 견적"), text: text("Hotels, tickets and experiences, quoted separately and clearly.", "Khách sạn, vé và trải nghiệm — báo giá riêng, rõ ràng.", "호텔, 티켓, 체험을 별도로 분명하게 안내해요.") },
      { name: text("Confirm — no deposit", "Xác nhận — không cần cọc", "확정 — 선금 없음"), text: text("Nothing to pay upfront.", "Không phải trả trước.", "미리 결제할 필요가 없어요.") },
      { name: text("Enjoy the day", "Tận hưởng chuyến đi", "여행 즐기기"), text: text("Your driver-guide picks you up and the plan is ready. Pay on the last day.", "Tài xế kiêm HDV đón quý khách, mọi thứ đã sẵn sàng. Thanh toán ngày cuối.", "드라이버 가이드가 픽업하고 모든 준비가 끝나 있어요. 결제는 마지막 날."), },
    ],
    bestFor: [text("Multi-day trips", "Hành trình nhiều ngày", "다일 여행"), text("Families", "Gia đình", "가족"), text("First time in Vietnam", "Lần đầu đến Việt Nam", "베트남 첫 방문")],
    related: { cat: "multi" },
  },
};

/** The ticket stubs on the tickets page: attractions that already appear in our itineraries. */
export const TICKET_STUBS: { name: L3; place: L3; image: string }[] = [
  { name: text("Ba Na Hills & cable car", "Bà Nà Hills & cáp treo", "바나힐 & 케이블카"), place: text("Golden Bridge", "Cầu Vàng", "골든브릿지"), image: "places/ba-na-hills.jpg" },
  { name: text("Hue Imperial City", "Đại Nội Huế", "후에 왕궁"), place: text("Hue", "Huế", "후에"), image: "places/hue.jpg" },
  { name: text("Marble Mountains", "Ngũ Hành Sơn", "오행산"), place: text("Da Nang", "Đà Nẵng", "다낭"), image: "places/marble-mountains.jpg" },
  { name: text("Basket boat, coconut forest", "Thuyền thúng rừng dừa", "코코넛 숲 바구니배"), place: text("Hoi An", "Hội An", "호이안"), image: "places/hoi-an-river.jpg" },
  { name: text("Lantern boat, Hoai River", "Thuyền đèn lồng sông Hoài", "호아이강 등불 보트"), place: text("Hoi An", "Hội An", "호이안"), image: "places/hoi-an-river-2.jpg" },
];

/** Cars on the private-car page. Guest limits follow the booking form's rule (guests ≤ seats − 1, the driver sits too). */
export const FLEET: { seats: 4 | 7 | 16; kind: L3; fits: L3 }[] = [
  { seats: 4, kind: text("Sedan", "Xe 4 chỗ", "세단"), fits: text("Couples & small families", "Cặp đôi & gia đình nhỏ", "커플 & 소가족") },
  { seats: 7, kind: text("SUV / MPV", "Xe 7 chỗ", "SUV / MPV"), fits: text("Families with luggage", "Gia đình nhiều hành lý", "짐이 많은 가족") },
  { seats: 16, kind: text("Minivan", "Xe 16 chỗ", "미니밴"), fits: text("Groups & friends", "Nhóm bạn & đoàn", "단체 & 친구") },
];
