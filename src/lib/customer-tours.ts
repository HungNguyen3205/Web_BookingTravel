import type { L3 } from "./destinations";

const text = (en: string, vi: string, ko: string): L3 => ({ en, vi, ko });
const stop = (name: L3, details: L3, image: string) => ({ name, text: details, image });

export type CustomerTour = {
  id: string;
  name: L3;
  duration: L3;
  description: L3;
  overview: L3;
  image: string;
  days: number | null;
  nights: number | null;
  featured: boolean;
  sortOrder: number;
  destinations: string[];
  stops: ReturnType<typeof stop>[];
};

/** Customer-provided routes. Durations, stops and afternoon times follow the supplied itinerary brief. */
export const customerTours: CustomerTour[] = [
  {
    id: "6-day", days: 6, nights: 5, featured: true, sortOrder: 10,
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
    name: text("Peaceful Countryside & Nature Discovery", "Bình yên đồng quê & khám phá thiên nhiên", "평화로운 전원 & 자연 탐방"),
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
];

export const customerTourById = new Map(customerTours.map((tour) => [tour.id, tour]));
export const customerBestFor: L3[] = [
  text("Couples", "Cặp đôi", "커플"), text("Families", "Gia đình", "가족"), text("Friends & small groups", "Bạn bè & nhóm nhỏ", "친구 & 소규모 그룹"),
];
