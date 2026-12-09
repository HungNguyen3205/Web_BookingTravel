import type { L3 } from "./destinations";

const text = (en: string, vi: string, ko: string): L3 => ({ en, vi, ko });
const stop = (name: L3, details: L3, image: string) => ({ name, text: details, image });

export type TourHighlight = { title: L3; body: L3 };
export type TourQuote = { heading: L3; body: L3 };

export type CustomerTour = {
  id: string;
  name: L3;
  duration: L3;
  description: L3;
  overview: L3;
  badge?: L3;
  includesNote?: L3;
  whyChoose: TourHighlight[];
  quote: TourQuote;
  image: string;
  days: number | null;
  nights: number | null;
  featured: boolean;
  sortOrder: number;
  destinations: string[];
  stops: ReturnType<typeof stop>[];
};

const hl = (title: L3, body: L3): TourHighlight => ({ title, body });

const SHARED_PRIVATE_CAR = hl(
  text("100% Private Transportation", "100% xe riêng — không ghép đoàn", "100% 단독 전용 차량"),
  text("Your own vehicle exclusively for your family or group — no strangers, no shared tours.", "Xe riêng phục vụ duy nhất gia đình hoặc nhóm của bạn, không ghép khách lạ.", "우리 가족과 일행만을 위한 전용 차량으로 다른 여행객과 합류하지 않습니다."),
);
const SHARED_DRIVER_GUIDE = hl(
  text("Driver-Guide · 15+ Years Experience", "Tài xế kiêm HDV · Hơn 15 năm kinh nghiệm", "15년+ 경력 드라이버 가이드"),
  text("Your friendly local driver is also your English-speaking guide — no need to hire separately.", "Một người vừa cầm lái an toàn vừa làm hướng dẫn viên giao tiếp tiếng Anh, am hiểu từng điểm đến.", "운전과 영어 가이드를 함께 맡는 15년 이상 경력의 현지 전문가가 동행합니다."),
);
const SHARED_VEHICLES = hl(
  text("Modern 4 · 7 · 16-Seat Vehicles", "Xe đời mới 4 · 7 · 16 chỗ", "쾌적한 4 · 7 · 16인승 차량"),
  text("Spotless, air-conditioned private vehicles matched to couples, families and small groups.", "Xe riêng sạch sẽ, máy lạnh mát sâu, phù hợp cặp đôi, gia đình và nhóm nhỏ.", "커플, 가족, 소규모 그룹에 맞춘 깔끔하고 시원한 최신 전용 차량."),
);
const SHARED_FLEXIBLE = hl(
  text("Flexible & Tailor-Made Pace", "Lịch trình linh hoạt theo nhịp riêng", "내 속도에 맞춘 유연한 일정"),
  text("Adjust departure times, add destinations or linger longer at the places you love.", "Tự do đổi giờ đón, thêm điểm ghé hoặc nán lại lâu hơn ở nơi bạn yêu thích.", "출발 시간과 코스를 자유롭게 조정하고 마음에 드는 곳에 더 머물 수 있습니다."),
);
const SHARED_ASSISTANCE = hl(
  text("Hotel, Tickets & Land Arrangements", "Hỗ trợ khách sạn, vé & dịch vụ mặt đất", "호텔 · 티켓 · 현지 수배 지원"),
  text("Optional personal assistance with preferred hotels, attraction tickets and local experiences.", "Hỗ trợ tư vấn đặt phòng khách sạn, vé tham quan và các trải nghiệm địa phương theo yêu cầu.", "선호 호텔, 관광지 티켓 및 현지 체험 예약까지 맞춤 상담으로 도와드립니다."),
);
const SHARED_NO_SHOPPING = hl(
  text("No Forced Shopping Stops", "Không ép mua sắm — chỉ trải nghiệm thật", "쇼핑 강요 없는 진짜 여행"),
  text("Your holiday, your choices — authentic local food, scenic viewpoints and hidden gems only.", "Kỳ nghỉ của bạn, lựa chọn của bạn — ưu tiên ẩm thực bản địa, cảnh đẹp và góc ít đông đúc.", "강요된 쇼핑 없이 현지 맛집과 아름다운 풍경, 숨은 명소에만 집중합니다."),
);
const SHARED_HOTEL_PICKUP = hl(
  text("Hotel Pick-Up & Drop-Off Included", "Đón & tiễn tận khách sạn ở Đà Nẵng", "다낭 호텔 왕복 픽업·샌딩"),
  text("Direct door-to-door private pick-up and comfortable return to your Da Nang hotel.", "Tài xế kiêm HDV đón tận sảnh khách sạn và đưa về tận nơi sau hành trình.", "다낭 호텔 로비에서 바로 출발해 일정 종료 후 호텔까지 안전하게 모셔다드립니다."),
);

/** Customer-provided routes. Durations, stops and afternoon times follow the supplied itinerary brief. */
export const customerTours: CustomerTour[] = [
  {
    id: "6-day", days: 6, nights: 5, featured: true, sortOrder: 10,
    badge: text("Complete 6-Day Escape", "Trọn vẹn nhất · 6N5Đ", "6일 베스트 코스"),
    includesNote: text(
      "Stay at one preferred hotel in Da Nang and enjoy daily private excursions without changing hotels or joining crowded group tours.",
      "Lưu trú cố định tại một khách sạn yêu thích ở Đà Nẵng và đi tham quan riêng mỗi ngày mà không cần đổi phòng hay ghép đoàn đông đúc.",
      "다낭의 선호 호텔 한 곳에 머물며 숙소를 옮기거나 단체 투어에 합류하지 않고 매일 단독 여행을 즐기세요.",
    ),
    whyChoose: [SHARED_PRIVATE_CAR, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_ASSISTANCE, SHARED_NO_SHOPPING],
    quote: {
      heading: text("Your Journey. Your Pace. Your Private Experience.", "Hành trình của bạn. Nhịp điệu của bạn. Trải nghiệm riêng tư.", "당신의 여정, 당신의 속도, 프라이빗한 경험."),
      body: text(
        "Whether you are travelling as a couple, with family, friends or a small group, our 15+ years local driver-guide team helps you discover Central Vietnam with ease, comfort and zero rushing.",
        "Dù đi cùng người thương, gia đình hay nhóm bạn, đội ngũ tài xế kiêm HDV hơn 15 năm kinh nghiệm luôn đồng hành để kỳ nghỉ miền Trung của bạn thật nhẹ nhàng, tinh tế và đáng nhớ.",
        "커플, 가족, 친구, 소규모 그룹 누구와 함께하든 15년 이상 경력의 현지 드라이버 가이드 팀이 편안하고 잊지 못할 중부 베트남 여행을 만들어 드립니다.",
      ),
    },
    name: text("Central Vietnam Private Journey · 6 Days", "Miền Trung riêng tư · 6 ngày 5 đêm", "베트남 중부 프라이빗 여행 · 6일"),
    duration: text("6 days / 5 nights", "6 ngày 5 đêm", "5박 6일"),
    description: text("Da Nang, Ba Na Hills, Hoi An and Hue, with one Da Nang hotel base.", "Đà Nẵng, Bà Nà, Hội An và Huế; lưu trú tại khách sạn yêu thích ở Đà Nẵng.", "다낭에 머물며 바나힐, 호이안, 후에를 여유롭게 둘러보세요."),
    overview: text(
      "Six days and five nights to discover Central Vietnam with your own private vehicle and an English-speaking local driver-guide. Stay at your preferred hotel in Da Nang and enjoy flexible daily excursions without changing hotels. From the Golden Bridge and coastal landmarks to Hoi An's lantern boats and the heritage of Hue, each day can be adjusted around your family, interests and pace. Hotel reservations, tickets and experiences are arranged and quoted separately according to your request.",
      "Sáu ngày năm đêm khám phá miền Trung cùng xe riêng và tài xế kiêm hướng dẫn viên địa phương giao tiếp tiếng Anh. Bạn lưu trú tại khách sạn yêu thích ở Đà Nẵng, tham quan mỗi ngày rồi trở về mà không cần đổi khách sạn. Từ Cầu Vàng, danh thắng ven biển đến thuyền đèn lồng Hội An và di sản Huế, lịch trình được điều chỉnh theo sở thích và nhịp điệu của gia đình. Việc đặt phòng, vé và trải nghiệm được tư vấn, báo giá riêng theo nhu cầu.",
      "영어로 소통하는 현지 드라이버 가이드와 전용 차량으로 즐기는 5박 6일 여행입니다. 다낭의 선호 호텔에 머물며 매일 다른 여행지를 둘러보고 돌아옵니다. 골든브릿지, 다낭 해안, 호이안 등불 보트와 후에의 유산까지 가족의 취향과 속도에 맞춰 조정합니다. 호텔, 티켓, 체험 예약은 요청에 따라 별도로 상담하고 견적을 안내합니다.",
    ),
    image: "places/ba-na-hills-2.jpg", destinations: ["da-nang", "ba-na-hills", "marble-mountains", "son-tra", "hoi-an", "hai-van-pass", "hue"],
    stops: [
      stop(text("Welcome to Da Nang", "Chào Đà Nẵng", "다낭 도착"), text("Airport pickup, private hotel transfer and check-in, followed by free time to relax and explore at your own pace.", "Đón sân bay, đưa về khách sạn nhận phòng. Nghỉ ngơi và tự do khám phá theo nhịp của bạn.", "공항 픽업 후 전용 차량으로 호텔에 이동해 체크인합니다. 이후 편하게 쉬거나 자유롭게 둘러보세요."), "places/da-nang.jpg"),
      stop(text("Ba Na Hills & Golden Bridge", "Bà Nà Hills & Cầu Vàng", "바나힐 & 골든브릿지"), text("Discover Ba Na Hills, walk the Golden Bridge, explore the French Village and enjoy the mountain scenery before returning to Da Nang.", "Khám phá Bà Nà Hills, dạo Cầu Vàng, tham quan Làng Pháp và ngắm cảnh núi rừng. Trở về Đà Nẵng.", "바나힐, 골든브릿지와 프렌치 빌리지를 둘러보고 산 풍경을 즐긴 뒤 다낭으로 돌아옵니다."), "places/ba-na-hills.jpg"),
      stop(text("Da Nang City & Coastal Highlights", "Đà Nẵng & những điểm đến ven biển", "다낭 시내 & 해안 명소"), text("Marble Mountains and Stone Carving Village; Linh Ung Pagoda and Lady Buddha; Dragon Bridge and Love Bridge; Cham Sculpture Museum; Da Nang Pink Cathedral; Han Market and local food experiences.", "Ngũ Hành Sơn và làng đá mỹ nghệ; chùa Linh Ứng, tượng Phật Bà; Cầu Rồng, Cầu Tình Yêu; Bảo tàng Điêu khắc Chăm; Nhà thờ Chính tòa Đà Nẵng; Chợ Hàn và trải nghiệm ẩm thực địa phương.", "오행산과 석조 마을, 린응사와 해수관음상, 용다리와 사랑의 다리, 참 조각 박물관, 다낭 핑크 성당, 한시장과 현지 음식을 경험합니다."), "places/son-tra.jpg"),
      stop(text("Hoi An Countryside & Lanterns", "Đồng quê Hội An & đèn lồng", "호이안 전원 & 등불 체험"), text("Cam Thanh Coconut Village and a traditional basket boat ride, followed by Hoi An Ancient Town. In the evening, enjoy a lantern boat ride on the Hoai River and the atmosphere of the old town.", "Tham quan làng dừa Cẩm Thanh, trải nghiệm thuyền thúng rồi khám phá phố cổ Hội An. Buổi tối đi thuyền đèn lồng trên sông Hoài, cảm nhận không gian phố cổ lên đèn.", "깜탄 코코넛 마을에서 바구니배를 타고 호이안 올드타운을 둘러봅니다. 저녁에는 호아이강 등불 보트와 옛 거리의 분위기를 즐깁니다."), "places/hoi-an-river.jpg"),
      stop(text("Hai Van Pass & Historic Hue", "Đèo Hải Vân & di sản Huế", "하이번 고개 & 역사 도시 후에"), text("Drive over Hai Van Pass, stop at Lap An Lagoon and Lang Co Beach, then visit Hue Imperial Citadel, Thien Mu Pagoda and Khai Dinh Royal Tomb. Return to Da Nang in the evening.", "Qua đèo Hải Vân, dừng tại đầm Lập An và biển Lăng Cô. Tham quan Đại Nội Huế, chùa Thiên Mụ và lăng Khải Định. Trở về Đà Nẵng vào buổi tối.", "하이번 고개를 넘어 랍안 라군과 랑꼬 해변에 들릅니다. 후에 왕궁, 티엔무 사원과 카이딘 황릉을 방문한 뒤 저녁에 다낭으로 돌아옵니다."), "places/hue.jpg"),
      stop(text("Departure", "Tạm biệt Đà Nẵng", "출국"), text("Private hotel pickup and a comfortable transfer to Da Nang International Airport, timed around your flight.", "Đón tại khách sạn và đưa ra sân bay quốc tế Đà Nẵng bằng xe riêng, theo giờ chuyến bay.", "항공편 시간에 맞춰 호텔에서 픽업해 전용 차량으로 다낭 국제공항까지 모셔다드립니다."), "places/da-nang-2.jpg"),
    ],
  },
  {
    id: "5-day", days: 5, nights: 4, featured: true, sortOrder: 20,
    badge: text("Most Popular · 5D4N", "Được chọn nhiều · 5N4Đ", "인기 4박 5일"),
    includesNote: text(
      "Includes private car & English-speaking driver-guide for all 5 days; optional assistance with hotels, attraction tickets and full land arrangements.",
      "Xe riêng & tài xế kiêm HDV giao tiếp tiếng Anh đồng hành trọn 5 ngày; hỗ trợ đặt khách sạn, vé tham quan và dịch vụ mặt đất theo yêu cầu.",
      "전 일정 전용 차량 및 영어 소통 드라이버 가이드 동행. 호텔, 관광지 티켓 및 현지 수배도 요청 시 함께 도와드립니다.",
    ),
    whyChoose: [SHARED_PRIVATE_CAR, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_ASSISTANCE, SHARED_NO_SHOPPING],
    quote: {
      heading: text("More than famous sights — unforgettable memories.", "Không chỉ là điểm đến — mà là những kỷ niệm khó quên.", "단순한 이동을 넘어 잊지 못할 추억으로."),
      body: text(
        "Our goal is not just to take you to beautiful places, but to create comfortable, stress-free memories throughout your 5 days in Da Nang, Hoi An and Hue.",
        "Mục tiêu của chúng tôi không chỉ đưa bạn đến những điểm đẹp nổi tiếng, mà còn mang lại sự thư thái và những kỷ niệm trọn vẹn suốt 5 ngày tại Đà Nẵng, Hội An và Huế.",
        "아름다운 명소를 안내하는 것을 넘어 다낭, 호이안, 후에에서 보내는 5일 내내 편안하고 행복한 추억을 만드는 것이 저희의 목표입니다.",
      ),
    },
    name: text("Central Vietnam Highlights · 5 Days", "Tinh hoa miền Trung · 5 ngày 4 đêm", "베트남 중부 하이라이트 · 5일"),
    duration: text("5 days / 4 nights", "5 ngày 4 đêm", "4박 5일"),
    description: text("Da Nang, Ba Na Hills, Hoi An's coconut forest and historic Hue.", "Đà Nẵng, Bà Nà, rừng dừa Hội An và cố đô Huế.", "다낭, 바나힐, 호이안 코코넛 숲과 후에의 유산."),
    overview: text("Discover the scenery, culture and history of Central Vietnam in five days and four nights. Your private driver-guide accompanies your own group from Da Nang and Son Tra to Ba Na Hills, Hoi An and Hue. Flexible stops, comfortable vehicles and help with hotels, attraction tickets and land arrangements make this a personal journey for couples, families and small groups.", "Năm ngày bốn đêm khám phá cảnh sắc, văn hóa và lịch sử miền Trung. Tài xế kiêm hướng dẫn viên đồng hành riêng cùng nhóm từ Đà Nẵng, Sơn Trà đến Bà Nà, Hội An và Huế. Điểm dừng linh hoạt, xe thoải mái cùng hỗ trợ đặt khách sạn, vé tham quan và dịch vụ mặt đất phù hợp cho cặp đôi, gia đình, nhóm nhỏ.", "4박 5일 동안 중부 베트남의 풍경과 문화, 역사를 경험하세요. 전담 드라이버 가이드와 함께 다낭, 선짜, 바나힐, 호이안과 후에를 여행합니다. 유연한 일정과 편안한 차량을 제공하며 호텔, 관광지 티켓과 현지 서비스 예약도 도와드립니다."),
    image: "places/hoi-an-river.jpg", destinations: ["da-nang", "son-tra", "marble-mountains", "ba-na-hills", "hoi-an", "hai-van-pass", "hue"],
    stops: [
      stop(text("Da Nang City Tour", "Khám phá thành phố Đà Nẵng", "다낭 시내 투어"), text("Airport pickup, Son Tra Peninsula, Linh Ung Pagoda and Lady Buddha, followed by Marble Mountains. Arrival-day stops are coordinated with your flight.", "Đón sân bay, tham quan bán đảo Sơn Trà, chùa Linh Ứng và tượng Phật Bà, sau đó khám phá Ngũ Hành Sơn. Các điểm tham quan ngày đầu được sắp xếp theo giờ chuyến bay.", "공항 픽업 후 선짜 반도, 린응사와 해수관음상, 오행산을 둘러봅니다. 도착일 코스는 항공편에 맞춰 조정합니다."), "places/son-tra.jpg"),
      stop(text("Ba Na Hills", "Bà Nà Hills", "바나힐"), text("Golden Bridge, French Village, the cable car experience and Fantasy Park, with time to enjoy the mountain views.", "Cầu Vàng, Làng Pháp, trải nghiệm cáp treo và Fantasy Park; dành thời gian ngắm cảnh núi rừng.", "골든브릿지, 프렌치 빌리지, 케이블카와 판타지 파크를 즐기며 산 풍경을 감상합니다."), "places/ba-na-hills.jpg"),
      stop(text("Hoi An & Coconut Forest", "Hội An & rừng dừa Cẩm Thanh", "호이안 & 코코넛 숲"), text("Explore Cam Thanh Coconut Forest by traditional basket boat, then discover Hoi An Ancient Town and its beautiful lantern streets in the evening.", "Khám phá rừng dừa Cẩm Thanh bằng thuyền thúng truyền thống, sau đó tham quan phố cổ Hội An và những con phố đèn lồng vào buổi tối.", "깜탄 코코넛 숲에서 전통 바구니배를 타고 호이안 올드타운과 저녁 등불 거리를 둘러봅니다."), "places/hoi-an.jpg"),
      stop(text("Hue Imperial City", "Cố đô Huế", "후에 왕궁"), text("Hai Van Pass, Lang Co Beach and Lap An Lagoon, followed by Khai Dinh Tomb and Hue Imperial City.", "Qua đèo Hải Vân, biển Lăng Cô và đầm Lập An; tham quan lăng Khải Định và Đại Nội Huế.", "하이번 고개, 랑꼬 해변과 랍안 라군을 지나 카이딘 황릉과 후에 왕궁을 방문합니다."), "places/hue.jpg"),
      stop(text("Relax & Departure", "Thư giãn & tiễn sân bay", "휴식 & 출국"), text("Free time for shopping or relaxing, followed by a private transfer to the airport for your flight.", "Tự do mua sắm hoặc nghỉ ngơi, sau đó xe riêng đưa ra sân bay theo giờ chuyến bay.", "자유롭게 쇼핑하거나 휴식한 뒤 항공편 시간에 맞춰 전용 차량으로 공항에 이동합니다."), "places/da-nang.jpg"),
    ],
  },
  {
    id: "4-day", days: 4, nights: 3, featured: true, sortOrder: 30,
    badge: text("Best Seller · 4D3N", "Bán chạy · 4N3Đ", "베스트 · 3박 4일"),
    includesNote: text(
      "No joining groups, no rushing — private airport pickup, Ba Na Hills, Coconut Forest, Hoi An lanterns and return transfer with hotel & ticket support on request.",
      "Không ghép đoàn, không vội vã — đón tiễn sân bay riêng, Bà Nà Hills, rừng dừa, phố cổ Hội An; hỗ trợ đặt khách sạn và vé tham quan theo nhu cầu.",
      "단체 합류나 서두름 없이 공항 픽업부터 바나힐, 코코넛 숲, 호이안 등불 거리까지 여유롭게. 호텔·티켓 예약 지원 가능.",
    ),
    whyChoose: [SHARED_PRIVATE_CAR, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_ASSISTANCE, SHARED_NO_SHOPPING],
    quote: {
      heading: text("Enjoy every moment with the people you love.", "Tận hưởng trọn vẹn từng khoảnh khắc bên người thân yêu.", "사랑하는 이들과 모든 순간을 여유롭게."),
      body: text(
        "We believe a great journey is not just about ticking off famous landmarks — it is about slowing down, tasting local culture and sharing unhurried days together.",
        "Chúng tôi tin một chuyến đi đẹp không chỉ là ghé đủ điểm nổi tiếng, mà là tận hưởng từng khoảnh khắc bình yên, khám phá văn hóa bản địa cùng người thân.",
        "좋은 여행은 유명 명소를 빠르게 도는 것이 아니라, 현지 문화를 느끼며 사랑하는 사람들과 여유로운 시간을 나누는 것입니다.",
      ),
    },
    name: text("Da Nang & Hoi An Escape · 4 Days", "Đà Nẵng & Hội An · 4 ngày 3 đêm", "다낭 & 호이안 여행 · 4일"),
    duration: text("4 days / 3 nights", "4 ngày 3 đêm", "3박 4일"),
    description: text("Coastal Da Nang, Golden Bridge and a lantern-lit evening in Hoi An.", "Đà Nẵng ven biển, Cầu Vàng và một buổi tối Hội An lung linh đèn lồng.", "다낭 해안, 골든브릿지와 등불이 빛나는 호이안의 저녁."),
    overview: text("Four days of beaches, mountain scenery, cultural heritage and local experiences in Da Nang and Hoi An. Travel with a private car and an English-speaking driver-guide, with a flexible schedule shaped around your interests. The team can help arrange hotels, attraction tickets and local experiences as part of your personal quotation.", "Bốn ngày tận hưởng biển, cảnh núi, di sản và trải nghiệm bản địa tại Đà Nẵng, Hội An. Xe riêng cùng tài xế kiêm hướng dẫn viên giao tiếp tiếng Anh, lịch trình linh hoạt theo sở thích. Đội ngũ hỗ trợ đặt khách sạn, vé tham quan và các trải nghiệm địa phương trong báo giá riêng của bạn.", "다낭과 호이안에서 해변, 산 풍경, 문화유산과 현지 체험을 즐기는 3박 4일 일정입니다. 영어로 소통하는 드라이버 가이드와 전용 차량으로 취향에 맞춰 여행합니다. 호텔, 티켓과 체험 예약은 개별 견적에 맞춰 도와드립니다."),
    image: "places/hoi-an-2.jpg", destinations: ["da-nang", "son-tra", "marble-mountains", "ba-na-hills", "hoi-an"],
    stops: [
      stop(text("Da Nang City Discovery", "Khám phá Đà Nẵng", "다낭 시내 탐방"), text("Airport pickup; Linh Ung Pagoda and Lady Buddha; Son Tra Peninsula; Marble Mountains; My Khe Beach; hotel check-in and free time.", "Đón sân bay; chùa Linh Ứng và tượng Phật Bà; bán đảo Sơn Trà; Ngũ Hành Sơn; biển Mỹ Khê; nhận phòng khách sạn và tự do nghỉ ngơi.", "공항 픽업, 린응사와 해수관음상, 선짜 반도, 오행산과 미케 해변을 둘러보고 호텔 체크인 후 자유 시간을 갖습니다."), "places/da-nang-2.jpg"),
      stop(text("Ba Na Hills & Golden Bridge", "Bà Nà Hills & Cầu Vàng", "바나힐 & 골든브릿지"), text("Ride the cable car, visit Golden Bridge, explore the French Village and Fantasy Park, then return to Da Nang.", "Trải nghiệm cáp treo, tham quan Cầu Vàng, khám phá Làng Pháp và Fantasy Park rồi trở về Đà Nẵng.", "케이블카, 골든브릿지, 프렌치 빌리지와 판타지 파크를 즐긴 뒤 다낭으로 돌아옵니다."), "places/ba-na-hills.jpg"),
      stop(text("Coconut Forest & Hoi An", "Rừng dừa & phố cổ Hội An", "코코넛 숲 & 호이안"), text("Cam Thanh Coconut Forest and a basket boat experience; Hoi An Ancient Town, Japanese Covered Bridge, local food and the lantern-lit streets in the evening.", "Rừng dừa Cẩm Thanh và trải nghiệm thuyền thúng; phố cổ Hội An, Chùa Cầu, ẩm thực địa phương và những con phố đèn lồng buổi tối.", "깜탄 코코넛 숲의 바구니배 체험 후 호이안 올드타운, 내원교, 현지 음식과 저녁 등불 거리를 즐깁니다."), "places/hoi-an.jpg"),
      stop(text("Relax & Departure", "Thư giãn & khởi hành", "휴식 & 출국"), text("Breakfast and free time for shopping or the beach, then a private transfer to Da Nang International Airport.", "Ăn sáng, tự do mua sắm hoặc thư giãn bên biển, sau đó xe riêng đưa ra sân bay quốc tế Đà Nẵng.", "아침 식사 후 쇼핑이나 해변에서 자유 시간을 보내고 전용 차량으로 다낭 국제공항에 이동합니다."), "places/da-nang.jpg"),
    ],
  },
  {
    id: "2-day", days: 2, nights: 1, featured: true, sortOrder: 40,
    badge: text("Short Escape · 2D1N", "Ngắn ngày · 2N1Đ", "알찬 1박 2일"),
    includesNote: text(
      "Arrival-day and departure-day schedules are adjusted around your actual flight times. Hotels and attraction tickets are confirmed separately in your personal quote.",
      "Lịch ngày đến và ngày về được điều chỉnh linh hoạt theo giờ bay thực tế của bạn. Khách sạn và vé tham quan được tư vấn, xác nhận riêng theo báo giá.",
      "도착일과 출국일 일정은 실제 항공편 시간에 맞춰 조정됩니다. 호텔과 관광지 티켓은 개별 견적에서 별도로 확인합니다.",
    ),
    whyChoose: [SHARED_PRIVATE_CAR, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_ASSISTANCE, SHARED_NO_SHOPPING],
    quote: {
      heading: text("Travel with local friends — even in just two days.", "Đồng hành như người bạn bản địa — dù chỉ trong 2 ngày.", "단 이틀이라도 현지 친구와 함께하는 여행."),
      body: text(
        "We don't just provide transportation. With 15+ years of local experience, we help you see the best of Da Nang, Hoi An and Ba Na Hills effortlessly.",
        "Chúng tôi không chỉ cung cấp dịch vụ xe đưa đón. Với hơn 15 năm kinh nghiệm bản địa, chúng tôi đồng hành như người bạn giúp bạn khám phá trọn vẹn Đà Nẵng, Hội An và Bà Nà.",
        "단순한 차량 이동이 아닙니다. 15년 이상 현지 경험으로 다낭, 호이안, 바나힐의 매력을 가장 편안하게 안내해 드립니다.",
      ),
    },
    name: text("Da Nang & Hoi An Short Escape · 2 Days", "Khám phá miền Trung · 2 ngày 1 đêm", "다낭 & 호이안 짧은 여행 · 2일"),
    duration: text("2 days / 1 night", "2 ngày 1 đêm", "1박 2일"),
    description: text("Da Nang, Hoi An and Ba Na Hills in a flexible short private journey.", "Đà Nẵng, Hội An và Bà Nà trong hành trình riêng ngắn ngày, linh hoạt.", "다낭, 호이안과 바나힐을 둘러보는 유연한 프라이빗 여행."),
    overview: text("A short journey with memorable experiences: coastal Da Nang and lantern-lit Hoi An on day one, followed by Ba Na Hills and the Golden Bridge on day two. Your private driver-guide coordinates pickup, visits and your airport or hotel drop-off. The final day's Ba Na visit is arranged around your flight time; hotels and tickets can be assisted with on request.", "Hành trình ngắn với nhiều trải nghiệm: Đà Nẵng ven biển và Hội An lên đèn trong ngày đầu, Bà Nà Hills và Cầu Vàng ở ngày thứ hai. Tài xế kiêm hướng dẫn viên điều phối điểm đón, các điểm tham quan và việc tiễn sân bay hoặc đưa về khách sạn. Thời gian tham quan Bà Nà ngày cuối được sắp xếp theo giờ bay; hỗ trợ đặt khách sạn và vé theo nhu cầu.", "첫날은 다낭 해안과 호이안 등불 거리, 둘째 날은 바나힐과 골든브릿지를 즐기는 짧은 여행입니다. 전담 드라이버 가이드가 픽업부터 관광, 공항 또는 호텔 이동까지 조정합니다. 마지막 날 바나힐 일정은 항공편에 맞춰 정하며 호텔과 티켓 예약도 요청하실 수 있습니다."),
    image: "places/ba-na-hills.jpg", destinations: ["da-nang", "marble-mountains", "son-tra", "hoi-an", "ba-na-hills"],
    stops: [
      stop(text("Da Nang, Marble Mountains & Hoi An", "Đà Nẵng, Ngũ Hành Sơn & Hội An", "다낭, 오행산 & 호이안"), text("Airport or hotel pickup; Marble Mountains with caves and pagodas; Linh Ung Pagoda and Lady Buddha; Son Tra coastal views; Hoi An Ancient Town and evening lantern streets. Return to your hotel in Da Nang for the night.", "Đón sân bay hoặc khách sạn; khám phá hang động, chùa chiền Ngũ Hành Sơn; chùa Linh Ứng, tượng Phật Bà; ngắm biển Sơn Trà; khám phá phố cổ và đèn lồng Hội An. Trở về nghỉ đêm tại khách sạn ở Đà Nẵng.", "공항 또는 호텔에서 픽업해 오행산 동굴과 사원, 린응사와 해수관음상, 선짜 해안을 둘러봅니다. 호이안 올드타운과 저녁 등불 거리를 즐긴 뒤 다낭 호텔로 돌아옵니다."), "places/hoi-an.jpg"),
      stop(text("Ba Na Hills, Golden Bridge & Departure", "Bà Nà, Cầu Vàng & tiễn sân bay", "바나힐, 골든브릿지 & 출국"), text("Breakfast at your hotel, then transfer to Ba Na Hills for Golden Bridge, French Village, the cable car and mountain views. Return to Da Nang for your airport transfer or hotel drop-off, with timing agreed around your onward plans.", "Ăn sáng tại khách sạn rồi đi Bà Nà Hills: Cầu Vàng, Làng Pháp, cáp treo và cảnh núi rừng. Trở về Đà Nẵng để ra sân bay hoặc về khách sạn, thời gian được thống nhất theo kế hoạch tiếp theo của bạn.", "호텔 조식 후 바나힐로 이동해 골든브릿지, 프렌치 빌리지, 케이블카와 산 풍경을 즐깁니다. 이후 다낭 공항 또는 호텔로 모셔다드리며 다음 일정에 맞춰 시간을 정합니다."), "places/ba-na-hills-2.jpg"),
    ],
  },
  {
    id: "danang", days: 1, nights: 0, featured: false, sortOrder: 60,
    badge: text("Full-Day Private City", "City tour riêng · 1 ngày", "다낭 시티 투어 · 1일"),
    includesNote: text(
      "Hotel pick-up and drop-off in Da Nang are included — visit Lady Buddha, My Khe Beach, Love Bridge, Dragon Bridge, Han Market and Marble Mountains at your own pace.",
      "Bao gồm đón và tiễn tận khách sạn tại Đà Nẵng — khám phá chùa Linh Ứng, biển Mỹ Khê, Cầu Tình Yêu, Cầu Rồng, Chợ Hàn và Ngũ Hành Sơn theo nhịp riêng của bạn.",
      "다낭 호텔 왕복 픽업 포함 — 린응사, 미케 해변, 사랑의 다리, 용다리, 한시장, 오행산을 원하는 속도로 둘러봅니다.",
    ),
    whyChoose: [SHARED_PRIVATE_CAR, SHARED_HOTEL_PICKUP, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_NO_SHOPPING],
    quote: {
      heading: text("Explore More – Worry Less – Enjoy Every Moment!", "Khám phá nhiều hơn – Nhẹ nhàng hơn – Tận hưởng từng khoảnh khắc!", "더 많이 발견하고, 걱정 없이 모든 순간을 즐기세요!"),
      body: text(
        "Have just one day in Da Nang? Let our local driver-guide show you the city's coastal views, sacred pagodas and vibrant local markets through the eyes of a friend.",
        "Chỉ có một ngày tại Đà Nẵng? Hãy để tài xế kiêm hướng dẫn viên bản địa đưa bạn cảm nhận trọn vẹn biển xanh, chùa cổ và nhịp sống phố thị đầy thân thiện.",
        "다낭에 하루만 머무시나요? 현지 드라이버 가이드가 친구의 시선으로 아름다운 해안과 사원, 활기찬 시장을 안내해 드립니다.",
      ),
    },
    name: text("Da Nang Private City Tour", "City tour Đà Nẵng riêng tư", "다낭 프라이빗 시티 투어"),
    duration: text("1 day", "1 ngày", "1일"),
    description: text("Lady Buddha, My Khe Beach, Dragon Bridge, Love Bridge, Han Market and Marble Mountains.", "Phật Bà, Mỹ Khê, Cầu Rồng, Cầu Tình Yêu, Chợ Hàn và Ngũ Hành Sơn.", "해수관음상, 미케 해변, 용다리, 사랑의 다리, 한시장과 오행산."),
    overview: text("Discover Da Nang's coastal scenery, spiritual landmarks and local culture in one private day. Your English-speaking local driver-guide picks you up at your hotel, takes you through the city's highlights at your pace and returns you comfortably afterwards. A personal city experience for couples, families and small groups.", "Một ngày riêng tư khám phá cảnh biển, công trình tâm linh và văn hóa Đà Nẵng. Tài xế kiêm hướng dẫn viên địa phương giao tiếp tiếng Anh đón tại khách sạn, đồng hành qua các điểm nổi bật theo nhịp của bạn rồi đưa về tận nơi. Phù hợp với cặp đôi, gia đình và nhóm nhỏ.", "다낭의 해안 풍경, 사원과 현지 문화를 하루 동안 프라이빗하게 만나보세요. 영어로 소통하는 현지 드라이버 가이드가 호텔에서 픽업해 원하는 속도로 명소를 안내하고 호텔까지 모셔다드립니다."),
    image: "places/da-nang-2.jpg", destinations: ["da-nang", "son-tra", "marble-mountains"],
    stops: [
      stop(text("Linh Ung Pagoda & Lady Buddha", "Chùa Linh Ứng & tượng Phật Bà", "린응사 & 해수관음상"), text("Visit Linh Ung Pagoda on Son Tra Peninsula, admire Lady Buddha and enjoy the ocean views.", "Viếng chùa Linh Ứng trên bán đảo Sơn Trà, chiêm ngưỡng tượng Phật Bà và ngắm cảnh biển.", "선짜 반도의 린응사와 해수관음상을 방문하고 바다 전망을 감상합니다."), "places/son-tra.jpg"),
      stop(text("My Khe Beach", "Biển Mỹ Khê", "미케 해변"), text("Enjoy Da Nang's white-sand coast and take time for seaside scenery.", "Tận hưởng khung cảnh bờ biển cát trắng Đà Nẵng và lưu lại những khoảnh khắc bên biển.", "다낭의 백사장과 아름다운 해안 풍경을 여유롭게 즐깁니다."), "places/da-nang.jpg"),
      stop(text("Love Bridge & Dragon Bridge", "Cầu Tình Yêu & Cầu Rồng", "사랑의 다리 & 용다리"), text("Discover two of the Han River's familiar landmarks and the city views around them.", "Khám phá hai biểu tượng quen thuộc bên sông Hàn và ngắm cảnh thành phố.", "한강의 대표 명소 두 곳을 둘러보며 다낭 시내 풍경을 감상합니다."), "places/da-nang-2.jpg"),
      stop(text("Han Market", "Chợ Hàn", "한시장"), text("Explore local specialties, souvenirs and everyday market life at your own pace.", "Tìm hiểu đặc sản, quà lưu niệm và nhịp sống chợ địa phương theo sở thích của bạn.", "현지 특산품과 기념품, 시장의 일상을 원하는 속도로 둘러봅니다."), "places/da-nang.jpg"),
      stop(text("Marble Mountains", "Ngũ Hành Sơn", "오행산"), text("Discover limestone peaks, ancient pagodas, caves and scenic viewpoints.", "Khám phá núi đá vôi, chùa cổ, hang động và những điểm ngắm cảnh.", "석회암 봉우리와 옛 사원, 동굴과 전망대를 둘러봅니다."), "places/marble-mountains.jpg"),
      stop(text("Return to Your Hotel", "Trở về khách sạn", "호텔 복귀"), text("Your private driver-guide brings you back to your hotel after the city tour.", "Tài xế kiêm hướng dẫn viên đưa bạn trở về khách sạn sau hành trình khám phá thành phố.", "시티 투어를 마친 뒤 전담 드라이버 가이드가 호텔까지 모셔다드립니다."), "places/road-trip.jpg"),
    ],
  },
  {
    id: "heritage", days: null, nights: null, featured: true, sortOrder: 50,
    badge: text("Afternoon · 13:00–20:00", "Tour chiều · 13:00–20:00", "오후 투어 · 13:00~20:00"),
    includesNote: text(
      "Private hotel pick-up at 13:00 and return 19:00–20:00 to Da Nang. Local food and coffee are at your own expense; times are indicative and can be adjusted during consultation.",
      "Xe riêng đón tại khách sạn lúc 13:00 và đưa về Đà Nẵng khoảng 19:00–20:00. Ăn uống và cà phê tự túc; khung giờ là lịch tham khảo, có thể điều chỉnh linh hoạt khi tư vấn.",
      "13:00 다낭 호텔 픽업, 19:00~20:00 복귀. 식사와 커피는 개별 부담이며, 시간표는 참고 일정으로 상담 시 조정 가능합니다.",
    ),
    whyChoose: [SHARED_PRIVATE_CAR, SHARED_HOTEL_PICKUP, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_NO_SHOPPING],
    quote: {
      heading: text("Travel with a local friend. Discover more. Enjoy every moment!", "Đi cùng người bạn bản địa. Khám phá nhiều hơn. Tận hưởng từng khoảnh khắc!", "현지 친구와 함께 더 깊이 발견하는 오후."),
      body: text(
        "Three Central Vietnam icons in one relaxed private afternoon — Marble Mountains, Cam Thanh basket boats and lantern-lit Hoi An Ancient Town.",
        "Ba biểu tượng đẹp nhất Đà Nẵng – Hội An gói gọn trong một buổi chiều thư thái: Ngũ Hành Sơn, rừng dừa Cẩm Thanh và phố cổ Hội An rực rỡ đèn lồng.",
        "오행산, 깜탄 코코넛 숲 바구니배, 그리고 등불이 켜진 호이안 올드타운까지 세 곳의 명소를 여유로운 오후 한 번에 만나보세요.",
      ),
    },
    name: text("Hoi An Afternoon & Lanterns Private Tour", "Hội An buổi chiều & đèn lồng", "호이안 오후 & 등불 프라이빗 투어"),
    duration: text("13:00–19:00/20:00", "13:00–19:00/20:00", "13:00~19:00/20:00"),
    description: text("Marble Mountains, Cam Thanh basket boats and Hoi An Ancient Town by evening.", "Ngũ Hành Sơn, thuyền thúng Cẩm Thanh và phố cổ Hội An lên đèn.", "오행산, 깜탄 바구니배와 저녁의 호이안 올드타운."),
    overview: text("A private afternoon from Da Nang through Marble Mountains and Cam Thanh Coconut Forest to lantern-lit Hoi An. Hotel pickup at 13:00 and return around 19:00–20:00 leave time for caves, basket boats and the old town. Explore the Japanese Covered Bridge, traditional houses and riverside streets; enjoy food or coffee at your own expense. Stops and pace are flexible with your driver-guide.", "Một buổi chiều riêng tư từ Đà Nẵng qua Ngũ Hành Sơn, rừng dừa Cẩm Thanh đến Hội An lên đèn. Đón khách sạn lúc 13:00, trở về khoảng 19:00–20:00, đủ thời gian khám phá hang động, đi thuyền thúng và dạo phố cổ. Tham quan Chùa Cầu, nhà cổ, phố ven sông; thưởng thức món ăn hoặc cà phê với chi phí tự túc. Điểm dừng và nhịp tham quan linh hoạt cùng tài xế kiêm hướng dẫn viên.", "13시에 다낭 호텔에서 출발해 오행산, 깜탄 코코넛 숲과 등불이 켜진 호이안을 즐기는 프라이빗 오후 투어입니다. 19~20시경 복귀하며 동굴, 바구니배, 내원교와 옛 가옥, 강변 거리를 둘러봅니다. 음식과 커피는 개인 부담이며 코스와 속도는 유연하게 조정합니다."),
    image: "places/hoi-an.jpg", destinations: ["marble-mountains", "hoi-an"],
    stops: [
      stop(text("13:00 · Hotel Pickup", "13:00 · Đón tại khách sạn", "13:00 · 호텔 픽업"), text("Your private driver-guide collects you directly from your hotel in Da Nang.", "Tài xế kiêm hướng dẫn viên đón bạn trực tiếp tại khách sạn ở Đà Nẵng.", "전담 드라이버 가이드가 다낭 호텔에서 직접 픽업합니다."), "places/road-trip.jpg"),
      stop(text("14:00 · Marble Mountains", "14:00 · Ngũ Hành Sơn", "14:00 · 오행산"), text("Explore caves and ancient pagodas, discover the spiritual heritage and enjoy views over the surrounding coast.", "Khám phá hang động, chùa cổ, tìm hiểu không gian văn hóa tâm linh và ngắm cảnh khu vực xung quanh.", "동굴과 옛 사원, 영적인 문화유산을 둘러보고 주변 해안 풍경을 감상합니다."), "places/marble-mountains.jpg"),
      stop(text("15:30 · Cam Thanh Coconut Forest", "15:30 · Rừng dừa Cẩm Thanh", "15:30 · 깜탄 코코넛 숲"), text("Ride a traditional Vietnamese basket boat through the water coconut forest and enjoy the local atmosphere.", "Trải nghiệm thuyền thúng truyền thống giữa rừng dừa nước, cảm nhận không khí bản địa.", "전통 베트남 바구니배를 타고 코코넛 숲과 현지 분위기를 즐깁니다."), "places/hoi-an-river.jpg"),
      stop(text("17:00 · Hoi An Ancient Town", "17:00 · Phố cổ Hội An", "17:00 · 호이안 올드타운"), text("Discover the old streets, Japanese Covered Bridge, traditional houses, lanterns and riverside scenery. Food and coffee are at your own expense.", "Dạo phố cổ, tham quan Chùa Cầu, nhà truyền thống, ngắm đèn lồng và cảnh ven sông. Ăn uống hoặc cà phê tự túc.", "옛 거리와 내원교, 전통 가옥, 등불과 강변을 둘러봅니다. 식사와 커피는 개인 부담입니다."), "places/hoi-an.jpg"),
      stop(text("19:00–20:00 · Return to Da Nang", "19:00–20:00 · Trở về Đà Nẵng", "19:00~20:00 · 다낭 복귀"), text("Relax in your private vehicle on the return to your hotel in Da Nang.", "Nghỉ ngơi trên xe riêng trong hành trình trở về khách sạn tại Đà Nẵng.", "전용 차량에서 편하게 쉬며 다낭 호텔로 돌아옵니다."), "places/road-trip-2.jpg"),
    ],
  },
  {
    id: "countryside", days: null, nights: null, featured: true, sortOrder: 0,
    badge: text("Unique · Slow Travel", "Mới lạ · Độc đáo", "시그니처 · 슬로우 트래블"),
    includesNote: text(
      "Off-the-beaten-path slow travel by bicycle & traditional boat, seamlessly connected by private vehicle and your 15+ years local driver-guide.",
      "Trải nghiệm chậm độc đáo kết hợp đạp xe đường làng và thuyền truyền thống, có xe riêng cùng tài xế kiêm HDV hơn 15 năm kinh nghiệm kết nối các chặng.",
      "자전거와 전통 보트로 즐기는 특별한 슬로우 트래블. 필요한 이동 구간은 전용 차량과 15년+ 경력 드라이버 가이드가 편안하게 연결합니다.",
    ),
    whyChoose: [
      hl(
        text("Beyond Mass Tourism", "Trải nghiệm riêng độc đáo — rời xa đám đông", "대중 관광을 벗어난 프라이빗 체험"),
        text("A handcrafted countryside route designed for travellers who want to slow down and feel real Vietnam.", "Hành trình thiết kế riêng cho du khách yêu thiên nhiên, muốn rời xa điểm đông đúc để cảm nhận nhịp sống thật.", "복잡한 관광지를 벗어나 진짜 베트남의 평화로운 일상을 느끼고 싶은 여행자를 위한 특별 코스."),
      ),
      hl(
        text("Peaceful Countryside Cycling", "Đạp xe thư thái qua đường làng & vườn rau", "평화로운 시골길 자전거 투어"),
        text("Cycle quiet village paths through Tra Que's green herb gardens and fresh countryside air.", "Đạp xe nhẹ nhàng qua những con đường làng rợp bóng xanh và vườn rau Trà Quế trong lành.", "짜꿰 채소 마을의 푸른 텃밭과 조용한 시골길을 자전거로 달리며 상쾌한 공기를 만끽하세요."),
      ),
      hl(
        text("Rivers & Traditional Boats", "Thuyền thúng rừng dừa & thuyền đèn lồng sông Thu Bồn", "전통 바구니배 & 투본강 등불 보트"),
        text("Drift through Bay Mau water coconut forest by basket boat and end with a glowing Thu Bon lantern boat.", "Trải nghiệm thuyền thúng rừng dừa Bảy Mẫu và khép lại ngày bằng thuyền hoa đăng lung linh trên sông Thu Bồn.", "바이머우 코코넛 숲 바구니배와 저녁 투본강 등불 보트로 잊지 못할 하루를 완성합니다."),
      ),
      hl(
        text("Authentic Traditional Crafts", "Gặp gỡ nghệ nhân làng gốm & làng mộc cổ", "전통 도자기 · 목공예 장인과의 만남"),
        text("Visit Thanh Ha Pottery Village and Kim Bong Carpentry Village to watch centuries-old craft skills.", "Khám phá làng gốm Thanh Hà và làng mộc Kim Bồng, chiêm ngưỡng đôi tay tài hoa của nghệ nhân Hội An.", "탄하 도자기 마을과 낌봉 목공 마을에서 수백 년 전통을 이어온 장인들의 솜씨를 만나보세요."),
      ),
      hl(
        text("Warm Rural Life & Duck Farm", "Đời sống thôn quê & trải nghiệm trang trại vịt", "따뜻한 농촌 일상 & 오리 농장 체험"),
        text("Meet welcoming local farmers and visit a countryside duck farm for genuine everyday moments.", "Gặp gỡ người dân địa phương thân thiện và ghé thăm trang trại vịt đồng quê đầy thú vị.", "친절한 현지 농부들과 어울리고 시골 오리 농장을 방문해 소박한 일상의 매력을 느껴보세요."),
      ),
      SHARED_DRIVER_GUIDE,
    ],
    quote: {
      heading: text("More than a tour – A journey to find peace.", "Hơn cả một chuyến tour – Hành trình tìm về bình yên.", "단순한 투어를 넘어 평화를 찾는 여정."),
      body: text(
        "The most beautiful travel memories are often found in the simplest moments: cycling along a quiet village road, watching farmers tend their gardens, drifting gently along a peaceful river and breathing in the fresh countryside air.",
        "Những ký ức du lịch đẹp nhất đôi khi đến từ điều giản dị nhất: đạp xe trên con đường làng yên ả, ngắm người nông dân chăm vườn rau xanh, thả thuyền nhẹ trôi trên dòng sông êm đềm và hít thở bầu không khí đồng quê trong lành.",
        "가장 아름다운 여행의 기억은 소박한 순간에 있습니다. 조용한 마을길을 자전거로 달리고, 텃밭을 가꾸는 농부들을 바라보며, 평화로운 강물 위를 천천히 떠내려가는 시간을 선물해 드립니다.",
      ),
    },
    name: text("Peaceful Countryside & Nature Discovery Tour", "Bình yên đồng quê & khám phá thiên nhiên", "평화로운 전원 & 자연 탐방"),
    duration: text("Tailor-made", "Theo lịch trình riêng", "맞춤 일정"),
    description: text("Cycle village roads, meet local artisans and finish with a lantern boat on the Thu Bon River.", "Đạp xe đường làng, gặp nghệ nhân và khép lại bằng thuyền đèn lồng trên sông Thu Bồn.", "마을길 자전거, 현지 장인과의 만남, 투본강 등불 보트로 마무리하는 여행."),
    overview: text("Slow down and discover the peaceful, authentic side of Da Nang and Hoi An. This private experience combines countryside cycling and traditional boat journeys with village life, craft traditions and time in nature. Follow the seven experiences below at a pace arranged with your local driver-guide; vehicle transfers connect the cycling and boat sections where needed. The duration, cycling arrangements and final itinerary are confirmed with your personal quote.", "Chậm lại để cảm nhận vẻ bình yên, chân thực của Đà Nẵng và Hội An. Hành trình riêng kết hợp đạp xe đồng quê, thuyền truyền thống, đời sống làng quê, nghề thủ công và thiên nhiên. Bảy trải nghiệm dưới đây được sắp xếp theo nhịp của bạn cùng tài xế kiêm hướng dẫn viên; xe kết nối các chặng đạp xe, đi thuyền khi cần. Thời lượng, phương án đạp xe và lịch trình cuối cùng được xác nhận trong báo giá riêng.", "다낭과 호이안의 평화롭고 진솔한 모습을 천천히 만나보세요. 전원 자전거, 전통 보트, 마을 생활과 수공예, 자연을 결합한 프라이빗 체험입니다. 아래 일곱 경험은 현지 드라이버 가이드와 속도에 맞춰 구성하며 필요한 구간은 차량으로 연결합니다. 소요 시간, 자전거 이용과 최종 일정은 개별 견적으로 확정합니다."),
    image: "places/hoi-an-river-2.jpg", destinations: ["marble-mountains", "hoi-an"],
    stops: [
      stop(text("Marble Mountains", "Ngũ Hành Sơn", "오행산"), text("Discover limestone mountains, ancient pagodas and caves at the beginning of your journey.", "Khám phá núi đá vôi, chùa cổ và hang động trong chặng đầu hành trình.", "여행의 시작으로 석회암 산과 옛 사원, 동굴을 둘러봅니다."), "places/marble-mountains.jpg"),
      stop(text("Bay Mau Coconut Forest", "Rừng dừa Bảy Mẫu", "바이머우 코코넛 숲"), text("Enjoy a traditional basket boat ride through the water coconut forest.", "Trải nghiệm thuyền thúng truyền thống giữa rừng dừa nước.", "전통 바구니배를 타고 코코넛 숲을 즐깁니다."), "places/hoi-an-river.jpg"),
      stop(text("Thanh Ha Pottery Village", "Làng gốm Thanh Hà", "탄하 도자기 마을"), text("Discover traditional pottery making and the skills of local artisans.", "Tìm hiểu nghề gốm truyền thống và bàn tay khéo léo của nghệ nhân địa phương.", "전통 도자기 제작과 현지 장인의 솜씨를 알아봅니다."), "places/hoi-an-2.jpg"),
      stop(text("Kim Bong Carpentry Village", "Làng mộc Kim Bồng", "낌봉 목공 마을"), text("Meet local craftspeople and learn about Vietnamese woodworking traditions.", "Gặp người thợ địa phương, tìm hiểu truyền thống nghề mộc Việt Nam.", "현지 장인을 만나 베트남 전통 목공예를 배웁니다."), "places/hoi-an-2.jpg"),
      stop(text("Tra Que Vegetable Village", "Làng rau Trà Quế", "짜꿰 채소 마을"), text("Cycle along countryside roads and green gardens to discover traditional farming life.", "Đạp xe qua đường làng và những khu vườn xanh, khám phá đời sống làm nông truyền thống.", "전원길과 푸른 텃밭을 자전거로 지나며 전통 농촌 생활을 만납니다."), "places/hoi-an-river-2.jpg"),
      stop(text("Local Duck Farm Experience", "Trải nghiệm trang trại vịt địa phương", "현지 오리 농장 체험"), text("Visit a countryside duck farm for a glimpse of the simple charm of everyday rural life.", "Ghé trang trại vịt ở vùng quê, cảm nhận nét mộc mạc trong đời sống thường ngày.", "전원의 오리 농장을 방문해 소박한 농촌 일상의 매력을 느껴봅니다."), "places/hoi-an-river-2.jpg"),
      stop(text("Thu Bon River Lantern Boat Ride", "Thuyền đèn lồng trên sông Thu Bồn", "투본강 등불 보트"), text("In the evening, take a peaceful traditional boat ride, release a floating lantern and make a wish as Hoi An glows with colourful lanterns.", "Buổi tối đi thuyền truyền thống, thả hoa đăng và gửi một điều ước khi Hội An rực sáng đèn lồng.", "저녁에는 전통 보트를 타고 소원을 담은 등불을 띄우며 호이안의 다채로운 등불을 감상합니다."), "places/hoi-an-river.jpg"),
    ],
  },
  // Owner's Jeep Tour Hue Countryside flyer (2026-12-07): itinerary and inclusions exactly as printed on it.
  {
    id: "jeep-hue", days: null, nights: null, featured: true, sortOrder: 1,
    badge: text("New · Jeep adventure", "Mới · Trải nghiệm xe Jeep", "신규 · 지프 투어"),
    includesNote: text(
      "Included: jeep, English-speaking driver, entrance tickets, drinks and lunch.",
      "Đã bao gồm: xe Jeep, tài xế giao tiếp tiếng Anh, vé tham quan, nước uống và bữa trưa.",
      "포함: 지프 차량, 영어 소통 기사, 입장권, 음료, 점심.",
    ),
    whyChoose: [
      hl(text("Open-Top Jeep Ride", "Ngồi xe Jeep mui trần", "오픈톱 지프 드라이브"), text("Explore the Hue countryside in a unique way — village roads, rice fields and lagoon views from a classic jeep.", "Khám phá vùng quê Huế theo cách rất riêng — đường làng, đồng lúa và đầm phá từ trên chiếc Jeep cổ điển.", "클래식 지프를 타고 마을길과 논, 라군 풍경 속에서 후에 시골을 색다르게 즐깁니다.")),
      hl(text("Uncle Ho Memorial House", "Nhà lưu niệm Bác Hồ", "호찌민 주석 기념관"), text("Begin at the memorial house in the Hue countryside.", "Bắt đầu hành trình tại nhà lưu niệm Bác Hồ ở vùng quê Huế.", "후에 시골의 호찌민 주석 기념관에서 여정을 시작합니다.")),
      hl(text("Ru Cha Mangrove Forest", "Rừng ngập mặn Rú Chá", "루짜 맹그로브 숲"), text("Walk among the twisting trees of a rare lagoon-side mangrove forest.", "Dạo giữa những thân cây uốn lượn của cánh rừng ngập mặn hiếm hoi bên phá.", "라군 옆 보기 드문 맹그로브 숲의 구불구불한 나무 사이를 걷습니다.")),
      hl(text("Tam Giang Lagoon", "Phá Tam Giang", "땀장 라군"), text("Fishing nets, small boats and wide open water at golden hour.", "Lưới đánh cá, thuyền nhỏ và mặt phá mênh mông trong nắng chiều.", "노을 속 어망과 작은 배, 끝없이 펼쳐진 물빛을 감상합니다.")),
      hl(text("Thuan An Beach", "Biển Thuận An", "투언안 해변"), text("Finish where the Perfume River meets the sea.", "Kết thúc tại bãi biển nơi sông Hương đổ ra biển.", "흐엉강이 바다와 만나는 해변에서 마무리합니다.")),
      hl(text("Everything Included", "Trọn gói, không phát sinh", "모든 것이 포함"), text("Jeep, English-speaking driver, entrance tickets, drinks and lunch are all part of the tour.", "Xe Jeep, tài xế nói tiếng Anh, vé tham quan, nước uống và bữa trưa đều đã có trong tour.", "지프, 영어 소통 기사, 입장권, 음료와 점심이 모두 포함됩니다.")),
    ],
    quote: {
      heading: text("Explore Hue countryside in a unique way.", "Khám phá làng quê Huế theo cách thật khác.", "후에의 시골을 색다르게 만나보세요."),
      body: text(
        "Leave the city behind in an open-top jeep: quiet villages, mangroves, the great lagoon and the sea — in one easy day with everything taken care of.",
        "Rời phố thị trên chiếc Jeep mui trần: làng quê yên ả, rừng ngập mặn, phá Tam Giang và biển — trọn một ngày nhẹ nhàng, mọi thứ đã được lo chu đáo.",
        "오픈톱 지프를 타고 도시를 벗어나 조용한 마을, 맹그로브 숲, 라군과 바다를 하루에 편안하게 만나보세요.",
      ),
    },
    name: text("Jeep Tour · Hue Countryside", "Tour xe Jeep · Làng quê Huế", "지프 투어 · 후에 시골"),
    duration: text("Day tour", "Tour trong ngày", "데이 투어"),
    description: text("Open-top jeep through Hue's countryside: mangroves, Tam Giang Lagoon and Thuan An Beach — lunch included.", "Xe Jeep mui trần qua làng quê Huế: rừng ngập mặn Rú Chá, phá Tam Giang, biển Thuận An — bao gồm bữa trưa.", "오픈톱 지프로 달리는 후에 시골: 맹그로브 숲, 땀장 라군, 투언안 해변 — 점심 포함."),
    overview: text(
      "Discover the countryside around Hue from an open-top jeep. The route visits Uncle Ho Memorial House, Ru Cha Mangrove Forest, Tam Giang Lagoon and Thuan An Beach. The jeep, an English-speaking driver, entrance tickets, drinks and lunch are included. Pick-up time and transfers from Da Nang or Hue are confirmed with your quote.",
      "Khám phá vùng quê quanh Huế trên chiếc Jeep mui trần. Lộ trình gồm Nhà lưu niệm Bác Hồ, rừng ngập mặn Rú Chá, phá Tam Giang và biển Thuận An. Đã bao gồm xe Jeep, tài xế giao tiếp tiếng Anh, vé tham quan, nước uống và bữa trưa. Giờ đón và phương án đưa đón từ Đà Nẵng hoặc Huế được xác nhận trong báo giá.",
      "오픈톱 지프를 타고 후에 주변 시골을 둘러봅니다. 호찌민 주석 기념관, 루짜 맹그로브 숲, 땀장 라군, 투언안 해변을 방문합니다. 지프, 영어 소통 기사, 입장권, 음료와 점심이 포함되며 픽업 시간과 다낭 또는 후에 출발 이동은 견적에서 확정합니다.",
    ),
    image: "places/hue-2.jpg", destinations: ["hue"],
    stops: [
      stop(text("Uncle Ho Memorial House", "Nhà lưu niệm Bác Hồ", "호찌민 주석 기념관"), text("The jeep journey begins at the memorial house in the Hue countryside.", "Hành trình xe Jeep bắt đầu tại nhà lưu niệm Bác Hồ ở vùng quê Huế.", "후에 시골의 기념관에서 지프 여정을 시작합니다."), "places/hue.jpg"),
      stop(text("Ru Cha Mangrove Forest", "Rừng ngập mặn Rú Chá", "루짜 맹그로브 숲"), text("A rare mangrove forest beside the lagoon, known for its twisting trees and quiet water paths.", "Cánh rừng ngập mặn hiếm hoi bên phá, nổi tiếng với những thân cây uốn lượn và lối nước yên tĩnh.", "구불구불한 나무와 고요한 물길로 유명한 라군 옆 맹그로브 숲입니다."), "places/hue-2.jpg"),
      stop(text("Tam Giang Lagoon", "Phá Tam Giang", "땀장 라군"), text("Wide open water, fishing nets and small boats — one of the loveliest sunsets around Hue.", "Mặt phá mênh mông, lưới đánh cá và thuyền nhỏ — một trong những nơi ngắm hoàng hôn đẹp nhất xứ Huế.", "넓은 물빛과 어망, 작은 배가 어우러진 후에 최고의 노을 명소입니다."), "places/hue.jpg"),
      stop(text("Thuan An Beach", "Biển Thuận An", "투언안 해변"), text("End the day at the beach where the Perfume River meets the sea.", "Khép lại ngày ở bãi biển nơi sông Hương đổ ra biển.", "흐엉강이 바다와 만나는 해변에서 하루를 마무리합니다."), "places/hue-2.jpg"),
    ],
  },
  ...routeTours(),
  ...partnerTours(),
];

/**
 * Popular Central Vietnam routes, run as private trips (own car + English-speaking driver-guide, no joining groups).
 * Added 2026-12-09 so every length has a choice (1 day · 2D1N · 3D2N …). Images are placeholders until the owner's
 * AI-made covers arrive (prompts: docs/tour-image-prompts.md).
 */
function routeTours(): CustomerTour[] {
  return [
    {
      id: "3-day", days: 3, nights: 2, featured: true, sortOrder: 35,
      badge: text("Heritage & Caves · 3D2N", "Di sản & hang động · 3N2Đ", "유산 & 동굴 · 2박 3일"),
      includesNote: text(
        "Nights in Hue and Phong Nha (or Dong Hoi). Hotels, cave tickets and boat fees are arranged and quoted separately on request.",
        "Nghỉ đêm tại Huế và Phong Nha (hoặc Đồng Hới). Khách sạn, vé động và vé thuyền được tư vấn, báo giá riêng theo yêu cầu.",
        "후에와 퐁냐(또는 동허이)에서 1박씩 머뭅니다. 호텔, 동굴 입장권, 보트 요금은 요청 시 별도 견적으로 준비합니다.",
      ),
      whyChoose: [SHARED_PRIVATE_CAR, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_ASSISTANCE, SHARED_NO_SHOPPING],
      quote: {
        heading: text("Two UNESCO sites, one easy private road trip.", "Hai di sản UNESCO, một chuyến xe riêng thong thả.", "두 곳의 유네스코 유산을 편안한 전용 차량으로."),
        body: text(
          "The road north is long — that is exactly why a private car and a driver who knows every stop make the difference: coffee on the Hai Van Pass, lunch where locals eat, caves before the crowds.",
          "Đường ra Quảng Bình khá xa — vì vậy xe riêng và người tài xế thuộc từng điểm dừng mới tạo nên khác biệt: cà phê trên đèo Hải Vân, bữa trưa ở quán người địa phương, vào động trước giờ đông khách.",
          "북쪽으로 가는 길은 멀기 때문에 전용 차량과 길을 잘 아는 기사님이 큰 차이를 만듭니다. 하이반 고개의 커피, 현지인 맛집, 붐비기 전의 동굴까지.",
        ),
      },
      name: text("Da Nang – Hue – Phong Nha · 3 Days", "Đà Nẵng – Huế – Phong Nha · 3 ngày 2 đêm", "다낭 – 후에 – 퐁냐 · 2박 3일"),
      duration: text("3 days / 2 nights", "3 ngày 2 đêm", "2박 3일"),
      description: text("Hai Van Pass, Hue Imperial City, Phong Nha and Paradise caves.", "Đèo Hải Vân, Đại Nội Huế, động Phong Nha và động Thiên Đường.", "하이반 고개, 후에 왕궁, 퐁냐 동굴과 천국 동굴."),
      overview: text(
        "Three private days linking Central Vietnam's two great UNESCO sites. Cross the Hai Van Pass to imperial Hue, continue north to Phong Nha – Ke Bang for a boat ride into Phong Nha Cave and the boardwalk of Paradise Cave, then return to Da Nang. Your driver-guide paces each day around you.",
        "Ba ngày riêng tư nối hai di sản UNESCO lớn của miền Trung. Vượt đèo Hải Vân đến cố đô Huế, tiếp tục ra Phong Nha – Kẻ Bàng ngồi thuyền vào động Phong Nha, đi lối gỗ trong động Thiên Đường rồi trở về Đà Nẵng. Tài xế kiêm hướng dẫn viên sắp xếp nhịp từng ngày theo quý khách.",
        "중부 베트남의 두 유네스코 유산을 잇는 3일 프라이빗 여행입니다. 하이반 고개를 넘어 후에 왕궁을 보고, 퐁냐-케방으로 이동해 배로 퐁냐 동굴에 들어가고 천국 동굴 산책로를 걸은 뒤 다낭으로 돌아옵니다.",
      ),
      image: "places/hue.jpg", destinations: ["hue", "quang-binh", "hai-van-pass", "da-nang"],
      stops: [
        stop(text("Hai Van Pass & Hue", "Đèo Hải Vân & cố đô Huế", "하이반 고개 & 후에"), text("Hotel pickup in Da Nang, Hai Van Pass viewpoints and Lang Co lagoon, then Hue: the Imperial City, Thien Mu Pagoda and dinner by the Perfume River. Night in Hue.", "Đón tại khách sạn Đà Nẵng, ngắm cảnh đèo Hải Vân, đầm Lăng Cô rồi đến Huế: Đại Nội, chùa Thiên Mụ, ăn tối bên sông Hương. Nghỉ đêm tại Huế.", "다낭 호텔 픽업 후 하이반 고개와 랑꼬 석호를 지나 후에 왕궁, 티엔무 사원을 방문하고 흐엉강변에서 저녁을 즐깁니다. 후에 1박."), "places/hue.jpg"),
        stop(text("Phong Nha & Paradise Caves", "Động Phong Nha & động Thiên Đường", "퐁냐 동굴 & 천국 동굴"), text("Drive north to Phong Nha – Ke Bang. Boat along the Son River into Phong Nha Cave, then the long wooden boardwalk of Paradise Cave. Night in Phong Nha or Dong Hoi.", "Đi ra Phong Nha – Kẻ Bàng. Ngồi thuyền trên sông Son vào động Phong Nha, sau đó đi lối gỗ dài trong động Thiên Đường. Nghỉ đêm tại Phong Nha hoặc Đồng Hới.", "퐁냐-케방으로 이동해 손강 보트로 퐁냐 동굴에 들어가고, 천국 동굴의 긴 나무 산책로를 걷습니다. 퐁냐 또는 동허이 1박."), "places/road-trip.jpg"),
        stop(text("Royal Tomb & Return", "Lăng vua & trở về Đà Nẵng", "황릉 & 다낭 복귀"), text("Drive back south with a stop at a royal tomb in Hue (Khai Dinh or Tu Duc) and lunch on the way, arriving in Da Nang in the late afternoon.", "Trên đường về ghé một lăng vua ở Huế (Khải Định hoặc Tự Đức) và ăn trưa, về đến Đà Nẵng vào cuối chiều.", "돌아오는 길에 후에의 황릉(카이딘 또는 뜨득)을 들르고 점심을 먹은 뒤 늦은 오후 다낭에 도착합니다."), "places/hue-2.jpg"),
      ],
    },
    {
      id: "quang-binh-2day", days: 2, nights: 1, featured: false, sortOrder: 45,
      badge: text("Cave adventure · 2D1N", "Khám phá hang động · 2N1Đ", "동굴 탐험 · 1박 2일"),
      includesNote: text(
        "A long drive each way (about 5–6 hours from Da Nang, 3 from Hue) — we can also pick you up in Hue. Hotel, cave tickets and boat fees are quoted separately.",
        "Mỗi chiều đi khá xa (khoảng 5–6 tiếng từ Đà Nẵng, 3 tiếng từ Huế) — có thể đón quý khách tại Huế. Khách sạn, vé động và vé thuyền được báo giá riêng.",
        "편도 이동 시간이 깁니다(다낭에서 약 5~6시간, 후에에서 3시간). 후에 픽업도 가능합니다. 호텔, 동굴 입장권, 보트 요금은 별도 견적입니다.",
      ),
      whyChoose: [SHARED_PRIVATE_CAR, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_ASSISTANCE, SHARED_HOTEL_PICKUP],
      quote: {
        heading: text("The caves are worth the drive.", "Hang động xứng đáng với quãng đường.", "그 길을 달려갈 가치가 있는 동굴."),
        body: text(
          "Phong Nha and Paradise Cave are among the most beautiful in Asia. We plan the timing so you arrive rested and see them before the day-trip crowds.",
          "Phong Nha và Thiên Đường thuộc hàng hang động đẹp nhất châu Á. Chúng tôi tính giờ để quý khách đến nơi thoải mái và vào động trước khi đông khách.",
          "퐁냐와 천국 동굴은 아시아에서 손꼽히는 아름다운 동굴입니다. 편하게 도착해 붐비기 전에 볼 수 있도록 시간을 맞춥니다.",
        ),
      },
      name: text("Quang Binh · Phong Nha & Paradise Cave · 2 Days", "Quảng Bình · Phong Nha & Thiên Đường · 2 ngày 1 đêm", "꽝빈 · 퐁냐 & 천국 동굴 · 1박 2일"),
      duration: text("2 days / 1 night", "2 ngày 1 đêm", "1박 2일"),
      description: text("Paradise Cave, a boat into Phong Nha Cave and a night among limestone peaks.", "Động Thiên Đường, thuyền vào động Phong Nha và một đêm giữa núi đá vôi.", "천국 동굴, 배로 들어가는 퐁냐 동굴, 석회암 산 속의 하룻밤."),
      overview: text(
        "Two private days for the cave lovers. Drive north to Phong Nha – Ke Bang National Park, walk the boardwalk of Paradise Cave in the afternoon, sleep among the limestone peaks and take the morning boat into Phong Nha Cave before heading back to Da Nang or Hue.",
        "Hai ngày riêng tư cho người mê hang động. Đi ra Vườn quốc gia Phong Nha – Kẻ Bàng, chiều đi lối gỗ trong động Thiên Đường, nghỉ đêm giữa núi đá vôi, sáng hôm sau ngồi thuyền vào động Phong Nha rồi trở về Đà Nẵng hoặc Huế.",
        "동굴을 좋아하는 분을 위한 2일 프라이빗 여행입니다. 퐁냐-케방 국립공원으로 이동해 오후에 천국 동굴을 걷고, 석회암 산 사이에서 하룻밤을 보낸 뒤 아침 보트로 퐁냐 동굴에 들어가고 다낭이나 후에로 돌아옵니다.",
      ),
      image: "places/hai-van-pass-2.jpg", destinations: ["quang-binh", "hai-van-pass", "hue"],
      stops: [
        stop(text("North to Paradise Cave", "Ra Quảng Bình · động Thiên Đường", "천국 동굴로"), text("Early pickup in Da Nang (or Hue), lunch on the way, then Paradise Cave in the afternoon. Night in Phong Nha.", "Đón sớm tại Đà Nẵng (hoặc Huế), ăn trưa trên đường, chiều tham quan động Thiên Đường. Nghỉ đêm tại Phong Nha.", "다낭(또는 후에)에서 이른 픽업 후 이동 중 점심을 먹고 오후에 천국 동굴을 관람합니다. 퐁냐 1박."), "places/road-trip-2.jpg"),
        stop(text("Phong Nha Cave by Boat & Return", "Thuyền vào động Phong Nha & trở về", "보트로 퐁냐 동굴 & 복귀"), text("Morning boat along the Son River into Phong Nha Cave, lunch, then the drive back to Hue or Da Nang.", "Sáng ngồi thuyền trên sông Son vào động Phong Nha, ăn trưa rồi trở về Huế hoặc Đà Nẵng.", "아침에 손강 보트로 퐁냐 동굴에 들어가고 점심 후 후에나 다낭으로 돌아갑니다."), "places/road-trip.jpg"),
      ],
    },
    {
      id: "my-son-hoi-an", days: 1, nights: 0, featured: false, sortOrder: 55,
      badge: text("Cham temples & old town", "Thánh địa Chăm & phố cổ", "참파 유적 & 올드타운"),
      includesNote: text(
        "Hotel pickup in Da Nang or Hoi An. Entrance tickets and the optional lantern boat are quoted separately.",
        "Đón tại khách sạn ở Đà Nẵng hoặc Hội An. Vé tham quan và thuyền thả đèn (tuỳ chọn) được báo giá riêng.",
        "다낭 또는 호이안 호텔 픽업. 입장권과 등불 보트(선택)는 별도 견적입니다.",
      ),
      whyChoose: [SHARED_PRIVATE_CAR, SHARED_HOTEL_PICKUP, SHARED_DRIVER_GUIDE, SHARED_VEHICLES, SHARED_FLEXIBLE, SHARED_NO_SHOPPING],
      quote: {
        heading: text("A thousand years in one day.", "Nghìn năm lịch sử trong một ngày.", "하루에 만나는 천 년의 역사."),
        body: text(
          "Morning among the Cham towers while the valley is still cool, afternoon and lanterns in Hoi An — two UNESCO sites, no rush.",
          "Buổi sáng giữa tháp Chăm khi thung lũng còn mát, buổi chiều và đèn lồng ở Hội An — hai di sản UNESCO, không vội vàng.",
          "선선한 아침에는 참파 탑 사이를, 오후와 저녁 등불은 호이안에서. 서두르지 않는 두 곳의 유네스코 유산.",
        ),
      },
      name: text("My Son Sanctuary & Hoi An · 1 Day", "Thánh địa Mỹ Sơn & Hội An · 1 ngày", "미선 유적 & 호이안 · 1일"),
      duration: text("1 day", "1 ngày", "1일"),
      description: text("Cham temple towers in a jungle valley, then Hoi An Ancient Town at lantern time.", "Tháp Chăm cổ giữa thung lũng xanh, rồi phố cổ Hội An lúc lên đèn.", "정글 계곡의 참파 탑, 그리고 등불이 켜지는 호이안 올드타운."),
      overview: text(
        "Start early for My Son Sanctuary, the red-brick Cham temples in a green valley, with a traditional dance show. After a Hoi An lunch of cao lau, stroll the Ancient Town — Japanese Covered Bridge, old houses, tailors — and stay for the lanterns before your driver takes you back.",
        "Khởi hành sớm đến Thánh địa Mỹ Sơn — quần thể tháp Chăm gạch đỏ giữa thung lũng xanh, xem múa Chăm truyền thống. Ăn trưa cao lầu Hội An, dạo phố cổ: Chùa Cầu, nhà cổ, tiệm may, và ở lại ngắm đèn lồng trước khi tài xế đưa về.",
        "이른 아침 붉은 벽돌의 참파 사원이 모인 미선 유적을 방문하고 전통 춤 공연을 봅니다. 호이안에서 까오러우로 점심을 먹고 내원교, 고택, 양복점을 둘러본 뒤 등불이 켜질 때까지 머뭅니다.",
      ),
      image: "places/my-son.jpg", destinations: ["my-son", "hoi-an"],
      stops: [
        stop(text("My Son Sanctuary", "Thánh địa Mỹ Sơn", "미선 유적"), text("Early pickup, the temple groups in the cool of the morning and a short Cham dance performance.", "Đón sớm, tham quan các cụm tháp khi trời còn mát và xem tiết mục múa Chăm.", "이른 픽업 후 선선한 아침에 사원군을 둘러보고 참족 전통 춤 공연을 봅니다."), "places/my-son.jpg"),
        stop(text("Hoi An Ancient Town", "Phố cổ Hội An", "호이안 올드타운"), text("Cao lau lunch, the Japanese Covered Bridge, old merchant houses and lantern streets in the evening.", "Ăn trưa cao lầu, Chùa Cầu, nhà cổ thương nhân và phố đèn lồng buổi tối.", "까오러우 점심, 내원교, 옛 상인 가옥, 저녁 등불 거리."), "places/hoi-an.jpg"),
        stop(text("Return to Your Hotel", "Trở về khách sạn", "호텔 복귀"), text("Your driver-guide takes you back to your hotel in Da Nang or Hoi An.", "Tài xế kiêm hướng dẫn viên đưa quý khách về khách sạn ở Đà Nẵng hoặc Hội An.", "다낭 또는 호이안 호텔까지 모셔다드립니다."), "places/road-trip.jpg"),
      ],
    },
  ];
}

/**
 * Experiences run with local partners and booked through us (offer received 2026-12-07). Only what the offer states
 * is published; programme, timing and inclusions are confirmed with each quote, and no price is shown.
 */
function partnerTours(): CustomerTour[] {
  const booked = hl(
    text("Fits Your Private Itinerary", "Kết hợp vào lịch trình riêng", "프라이빗 일정에 맞춰 예약"),
    text("We book it for you and fit it around the rest of your days with us.", "Chúng tôi đặt chỗ và sắp xếp khớp với các ngày còn lại trong hành trình của quý khách.", "예약을 대신하고 나머지 일정과 자연스럽게 맞춰 드립니다."),
  );
  const note = text(
    "Run with a trusted local partner and booked through us; programme, timing and inclusions are confirmed with your quote.",
    "Thực hiện cùng đối tác địa phương uy tín, đặt qua chúng tôi; chương trình, thời gian và dịch vụ bao gồm được xác nhận trong báo giá.",
    "신뢰할 수 있는 현지 파트너와 진행하며 저희를 통해 예약합니다. 프로그램, 시간, 포함 사항은 견적에서 확정합니다.",
  );
  return [
    {
      id: "son-tra-sea", days: null, nights: null, featured: false, sortOrder: 60,
      includesNote: note,
      whyChoose: [
        hl(text("Snorkelling", "Lặn biển ngắm san hô", "스노클링"), text("Clear water around the Son Tra Peninsula.", "Làn nước trong xanh quanh bán đảo Sơn Trà.", "선짜 반도의 맑은 바다에서 즐깁니다.")),
        hl(text("Stand-Up Paddle (SUP)", "Chèo SUP", "SUP 패들보드"), text("Paddle along the calm coast at your own pace.", "Chèo ván dọc bờ biển êm theo nhịp của bạn.", "잔잔한 해안을 따라 내 속도로 패들링합니다.")),
        hl(text("Fishing", "Câu cá", "낚시"), text("Try your hand at fishing off the peninsula.", "Thử tài câu cá ở vùng biển bán đảo.", "반도 앞바다에서 낚시를 체험합니다.")),
        booked,
      ],
      quote: {
        heading: text("A day on the water at Son Tra.", "Một ngày trên biển Sơn Trà.", "선짜 바다에서 보내는 하루."),
        body: text("Snorkel, paddle and fish on Da Nang's green peninsula.", "Lặn biển, chèo SUP và câu cá trên bán đảo xanh của Đà Nẵng.", "다낭의 푸른 반도에서 스노클링, 패들보드, 낚시를 즐겨 보세요."),
      },
      name: text("Son Tra Sea Day: Snorkelling, SUP & Fishing", "Lặn biển, chèo SUP & câu cá Sơn Trà", "선짜 바다 체험: 스노클링 · SUP · 낚시"),
      duration: text("Sea experience", "Trải nghiệm biển", "바다 체험"),
      description: text("Snorkel, paddle a SUP board and try fishing on the Son Tra Peninsula.", "Lặn biển, chèo SUP và câu cá tại bán đảo Sơn Trà.", "선짜 반도에서 스노클링, SUP, 낚시를 즐겨요."),
      overview: text(
        "A sea experience on the Son Tra Peninsula in Da Nang: snorkelling, stand-up paddle boarding and fishing. It runs with a local partner and we arrange it around the rest of your private itinerary. Programme, timing and inclusions are confirmed with your quote.",
        "Trải nghiệm biển tại bán đảo Sơn Trà, Đà Nẵng: lặn biển, chèo SUP và câu cá. Chương trình thực hiện cùng đối tác địa phương và được chúng tôi sắp xếp khớp với lịch trình riêng của quý khách. Chương trình, thời gian và dịch vụ bao gồm được xác nhận trong báo giá.",
        "다낭 선짜 반도에서 스노클링, 스탠드업 패들보드, 낚시를 즐기는 바다 체험입니다. 현지 파트너와 진행하며 나머지 프라이빗 일정에 맞춰 예약해 드립니다. 프로그램, 시간, 포함 사항은 견적에서 확정합니다.",
      ),
      image: "places/son-tra-2.jpg", destinations: ["son-tra", "da-nang"],
      stops: [
        stop(text("Snorkelling", "Lặn biển", "스노클링"), text("Explore the clear water around the Son Tra Peninsula.", "Khám phá làn nước trong xanh quanh bán đảo Sơn Trà.", "선짜 반도 주변의 맑은 바다를 탐험합니다."), "places/son-tra.jpg"),
        stop(text("Stand-Up Paddle (SUP)", "Chèo SUP", "SUP 패들보드"), text("Paddle along the calm coastline.", "Chèo ván dọc bờ biển êm ả.", "잔잔한 해안선을 따라 패들링합니다."), "places/son-tra-2.jpg"),
        stop(text("Fishing", "Câu cá", "낚시"), text("Try fishing off the peninsula.", "Thử câu cá ở vùng biển bán đảo.", "반도 앞바다에서 낚시를 체험합니다."), "places/da-nang-2.jpg"),
      ],
    },
    {
      id: "jeep-adventure", days: null, nights: null, featured: false, sortOrder: 61,
      includesNote: note,
      whyChoose: [
        hl(text("Son Tra Peninsula", "Bán đảo Sơn Trà", "선짜 반도"), text("Forest roads and sea views above Da Nang.", "Cung đường rừng và biển phía trên Đà Nẵng.", "다낭 위 숲길과 바다 전망.")),
        hl(text("Hoi An", "Hội An", "호이안"), text("Villages and countryside around the old town.", "Làng quê và đồng ruộng quanh phố cổ.", "올드타운 주변의 마을과 전원.")),
        hl(text("Hai Van Pass", "Đèo Hải Vân", "하이반 고개"), text("The famous coastal pass, in an open-top jeep.", "Cung đèo ven biển nổi tiếng trên xe Jeep mui trần.", "오픈톱 지프로 달리는 유명한 해안 고개.")),
        booked,
      ],
      quote: {
        heading: text("Three roads, one open-top jeep.", "Ba cung đường, một chiếc Jeep mui trần.", "세 가지 길, 한 대의 오픈톱 지프."),
        body: text("Choose Son Tra, Hoi An or Hai Van — or ask us which suits your trip.", "Chọn Sơn Trà, Hội An hoặc Hải Vân — hoặc để chúng tôi gợi ý cung phù hợp.", "선짜, 호이안, 하이반 중 선택하거나 어울리는 코스를 추천받으세요."),
      },
      name: text("Jeep Tour: Son Tra · Hoi An · Hai Van", "Tour xe Jeep Sơn Trà · Hội An · Hải Vân", "지프 투어: 선짜 · 호이안 · 하이반"),
      duration: text("3 routes to choose", "3 cung đường tùy chọn", "3개 코스 중 선택"),
      description: text("An open-top jeep ride on Son Tra Peninsula, around Hoi An or over Hai Van Pass.", "Xe Jeep mui trần trên bán đảo Sơn Trà, quanh Hội An hoặc qua đèo Hải Vân.", "선짜 반도, 호이안, 하이반 고개를 오픈톱 지프로 달려요."),
      overview: text(
        "A jeep tour with three routes to choose from: the Son Tra Peninsula, the Hoi An area or the Hai Van Pass. It runs with a local partner and we arrange it around the rest of your private itinerary. Programme, timing and inclusions are confirmed with your quote.",
        "Tour xe Jeep với ba cung đường tùy chọn: bán đảo Sơn Trà, khu vực Hội An hoặc đèo Hải Vân. Chương trình thực hiện cùng đối tác địa phương và được chúng tôi sắp xếp khớp với lịch trình riêng của quý khách. Chương trình, thời gian và dịch vụ bao gồm được xác nhận trong báo giá.",
        "선짜 반도, 호이안 지역, 하이반 고개 중 하나를 고르는 지프 투어입니다. 현지 파트너와 진행하며 나머지 프라이빗 일정에 맞춰 예약해 드립니다. 프로그램, 시간, 포함 사항은 견적에서 확정합니다.",
      ),
      image: "places/hai-van-pass-2.jpg", destinations: ["son-tra", "hoi-an", "hai-van-pass"],
      stops: [
        stop(text("Route 1 · Son Tra Peninsula", "Cung 1 · Bán đảo Sơn Trà", "코스 1 · 선짜 반도"), text("Forest roads and sea views on Da Nang's green peninsula.", "Cung đường rừng và biển trên bán đảo xanh của Đà Nẵng.", "다낭의 푸른 반도에서 숲길과 바다 전망을 즐깁니다."), "places/son-tra.jpg"),
        stop(text("Route 2 · Hoi An", "Cung 2 · Hội An", "코스 2 · 호이안"), text("Villages and countryside around Hoi An.", "Làng quê và đồng ruộng quanh Hội An.", "호이안 주변의 마을과 전원을 달립니다."), "places/hoi-an-2.jpg"),
        stop(text("Route 3 · Hai Van Pass", "Cung 3 · Đèo Hải Vân", "코스 3 · 하이반 고개"), text("The famous coastal pass between Da Nang and Hue.", "Cung đèo ven biển nổi tiếng giữa Đà Nẵng và Huế.", "다낭과 후에 사이의 유명한 해안 고개입니다."), "places/hai-van-pass.jpg"),
      ],
    },
    {
      id: "scent-workshop", days: null, nights: null, featured: false, sortOrder: 62,
      includesNote: note,
      whyChoose: [
        hl(text("Blend Your Own Perfume", "Tự pha nước hoa của riêng bạn", "나만의 향수 만들기"), text("Create a scent to take home.", "Tạo mùi hương mang về làm kỷ niệm.", "집에 가져갈 나만의 향을 만듭니다.")),
        hl(text("Make a Scented Candle", "Tự làm nến thơm", "향초 만들기"), text("Pour and scent a candle by hand.", "Tự tay đổ và tạo hương cho cây nến.", "직접 향초를 부어 만듭니다.")),
        hl(text("Hoi An or Da Nang", "Hội An hoặc Đà Nẵng", "호이안 또는 다낭"), text("Two workshops: in Hoi An and in central Da Nang.", "Hai địa điểm: Hội An và trung tâm Đà Nẵng.", "호이안과 다낭 시내 두 곳에서 진행합니다.")),
        hl(text("Groups & Companies", "Nhóm & doanh nghiệp", "단체 · 기업"), text("Private workshops for companies and organisations on request.", "Nhận tổ chức workshop riêng cho cơ quan, doanh nghiệp theo yêu cầu.", "기업 · 기관 전용 워크숍도 요청 시 진행합니다.")),
      ],
      quote: {
        heading: text("Take home a scent of Central Vietnam.", "Mang về một mùi hương miền Trung.", "중부 베트남의 향을 담아 가세요."),
        body: text("A hands-on workshop for couples, families and groups.", "Workshop thực hành cho cặp đôi, gia đình và nhóm.", "커플, 가족, 단체를 위한 체험 워크숍."),
      },
      name: text("Perfume & Scented Candle Workshop", "Workshop nước hoa & nến thơm", "향수 · 향초 만들기 워크숍"),
      duration: text("Workshop", "Workshop", "워크숍"),
      description: text("Blend a perfume or make a scented candle in Hoi An or Da Nang.", "Tự pha nước hoa hoặc làm nến thơm tại Hội An hoặc Đà Nẵng.", "호이안 또는 다낭에서 향수와 향초를 만들어요."),
      overview: text(
        "A hands-on workshop where you blend your own perfume or make a scented candle, in Hoi An or in Da Nang. Private sessions for companies and organisations can be arranged on request. Programme, timing and inclusions are confirmed with your quote.",
        "Workshop thực hành tự pha nước hoa hoặc làm nến thơm, tại Hội An hoặc Đà Nẵng. Nhận tổ chức buổi riêng cho cơ quan, doanh nghiệp theo yêu cầu. Chương trình, thời gian và dịch vụ bao gồm được xác nhận trong báo giá.",
        "호이안 또는 다낭에서 나만의 향수나 향초를 만드는 체험 워크숍입니다. 기업 · 기관 전용 세션도 요청 시 준비해 드립니다. 프로그램, 시간, 포함 사항은 견적에서 확정합니다.",
      ),
      image: "places/hoi-an.jpg", destinations: ["hoi-an", "da-nang"],
      stops: [
        stop(text("Hoi An workshop", "Workshop tại Hội An", "호이안 워크숍"), text("Nguyen Hoang Street, Hoi An.", "Đường Nguyễn Hoàng, Hội An.", "호이안 응우옌호앙 거리."), "places/hoi-an.jpg"),
        stop(text("Da Nang workshop", "Workshop tại Đà Nẵng", "다낭 워크숍"), text("Ong Ich Khiem Street, opposite Con Market, Da Nang.", "Đường Ông Ích Khiêm, đối diện chợ Cồn, Đà Nẵng.", "다낭 꼰 시장 맞은편 옹익키엠 거리."), "places/da-nang.jpg"),
      ],
    },
  ];
}

export const customerTourById = new Map(customerTours.map((tour) => [tour.id, tour]));
export const customerBestFor: L3[] = [
  text("Couples", "Cặp đôi", "커플"), text("Families", "Gia đình", "가족"), text("Friends & small groups", "Bạn bè & nhóm nhỏ", "친구 & 소규모 그룹"),
];
