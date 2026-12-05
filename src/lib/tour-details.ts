import type { L3 } from "./destinations";
import { customerBestFor, customerTours } from "./customer-tours";

export type TourDetail = {
  overview: L3;
  stops: { name: L3; text: L3 }[];
  bestFor: L3[];
  destinations: string[];
};

const defaultTourDetails: Record<string, TourDetail> = {
  "5-day": {
    overview: {
      en: "Five unhurried days through the best of Central Vietnam: ancient towns, mountain-top views, imperial Hue and the coast of Da Nang. You travel in your own private car with a local driver who shares the stories behind each place. The plan is a starting point, so we can adjust the pace and stops to suit you. There is no deposit, and you pay on the last day.",
      vi: "Năm ngày thong thả khám phá những điều đẹp nhất của miền Trung: phố cổ, đỉnh núi mây trời, cố đô Huế và biển Đà Nẵng. Bạn đi xe riêng cùng tài xế địa phương, người sẽ kể cho bạn nghe câu chuyện của từng nơi. Lịch trình chỉ là gợi ý, chúng tôi có thể điều chỉnh nhịp độ và điểm dừng theo ý bạn. Không cần đặt cọc, bạn thanh toán vào ngày cuối.",
      ko: "고대 도시와 산 정상의 절경, 왕조의 도시 후에, 다낭 해변까지 중부 베트남의 핵심을 여유롭게 둘러보는 5일 일정이에요. 각 장소에 얽힌 이야기를 들려주는 현지 기사님과 함께 전용 차량으로 이동해요. 일정은 기본안일 뿐이라 원하시는 속도와 방문지에 맞춰 조정할 수 있어요. 예약금 없이 마지막 날 결제하시면 돼요.",
    },
    stops: [
      {
        name: { en: "Day 1 · Arrival in Da Nang", vi: "Ngày 1 · Đến Đà Nẵng", ko: "1일차 · 다낭 도착" },
        text: {
          en: "Your driver meets you at Da Nang Airport and takes you straight to your hotel to check in and rest.",
          vi: "Tài xế đón bạn tại sân bay Đà Nẵng và đưa thẳng về khách sạn để nhận phòng, nghỉ ngơi.",
          ko: "다낭 공항에서 기사님을 만나 호텔로 바로 이동해 체크인하고 편히 쉬어요.",
        },
      },
      {
        name: { en: "Day 2 · Marble Mountains, My Son & Hoi An", vi: "Ngày 2 · Ngũ Hành Sơn, Mỹ Sơn & Hội An", ko: "2일차 · 오행산, 미선 유적 & 호이안" },
        text: {
          en: "Explore the caves of Marble Mountains and the Cham temples of My Son, ride a basket boat in the coconut palms, then stroll lantern-lit Hoi An.",
          vi: "Khám phá hang động Ngũ Hành Sơn và đền tháp Chăm ở Mỹ Sơn, trải nghiệm thuyền thúng giữa rừng dừa, rồi dạo phố cổ Hội An lung linh đèn lồng.",
          ko: "오행산 동굴과 미선 유적의 참파 사원을 둘러보고, 코코넛 숲에서 바구니배를 탄 뒤 등불이 빛나는 호이안을 거닐어요.",
        },
      },
      {
        name: { en: "Day 3 · Ba Na Hills & Golden Bridge", vi: "Ngày 3 · Bà Nà Hills & Cầu Vàng", ko: "3일차 · 바나힐 & 골든브릿지" },
        text: {
          en: "Ride the cable car into the mountains, walk the Golden Bridge, and spend the day in the French Village and Fantasy Park.",
          vi: "Đi cáp treo lên núi, dạo bước trên Cầu Vàng và vui chơi cả ngày tại Làng Pháp và Fantasy Park.",
          ko: "케이블카를 타고 산에 올라 골든브릿지를 걷고, 프렌치 빌리지와 판타지 파크에서 하루를 즐겨요.",
        },
      },
      {
        name: { en: "Day 4 · Hai Van Pass & Hue", vi: "Ngày 4 · Đèo Hải Vân & Huế", ko: "4일차 · 하이번 고개 & 후에" },
        text: {
          en: "Drive over the Hai Van Pass and past Lap An Lagoon to Hue, visiting the Imperial City, Khai Dinh Tomb, Thien Mu Pagoda and an incense village.",
          vi: "Vượt đèo Hải Vân, ngang qua đầm Lập An để ra Huế, tham quan Đại Nội, lăng Khải Định, chùa Thiên Mụ và làng hương.",
          ko: "하이번 고개를 넘고 랍안 라군을 지나 후에로 가서 왕궁, 카이딘 황릉, 티엔무 사원, 향 마을을 둘러봐요.",
        },
      },
      {
        name: { en: "Day 5 · Son Tra & departure", vi: "Ngày 5 · Sơn Trà & tiễn sân bay", ko: "5일차 · 선짜 반도 & 출국" },
        text: {
          en: "Visit Linh Ung Pagoda and the Lady Buddha on Son Tra Peninsula, then a private transfer to the airport for your flight.",
          vi: "Viếng chùa Linh Ứng và tượng Phật Bà trên bán đảo Sơn Trà, sau đó xe riêng đưa bạn ra sân bay.",
          ko: "선짜 반도의 린응사와 해수관음상을 둘러본 뒤 전용 차량으로 공항까지 모셔다드려요.",
        },
      },
    ],
    bestFor: [
      { en: "First-time visitors", vi: "Lần đầu đến miền Trung", ko: "중부 베트남 첫 여행" },
      { en: "Families", vi: "Gia đình", ko: "가족 여행" },
      { en: "Couples & honeymooners", vi: "Cặp đôi & tuần trăng mật", ko: "커플 & 신혼여행" },
    ],
    destinations: ["da-nang", "marble-mountains", "my-son", "hoi-an", "ba-na-hills", "hai-van-pass", "hue", "son-tra"],
  },
  heritage: {
    overview: {
      en: "One day, three very different worlds: sacred caves, a thousand-year-old temple valley and the lantern-lit streets of Hoi An. Your private driver handles the roads so you can simply enjoy each place at your own pace. Along the way, there is time for a fun basket boat ride and plenty of local stories. It is a full, rewarding day that ends as Hoi An begins to glow.",
      vi: "Một ngày, ba thế giới khác biệt: hang động linh thiêng, thung lũng đền tháp nghìn năm và phố cổ Hội An lung linh đèn lồng. Tài xế riêng lo trọn đường đi để bạn chỉ việc tận hưởng từng điểm đến theo nhịp của mình. Trên đường còn có trải nghiệm thuyền thúng thú vị và nhiều câu chuyện địa phương. Một ngày trọn vẹn khép lại khi Hội An bắt đầu lên đèn.",
      ko: "신성한 동굴, 천 년 역사의 사원 계곡, 등불이 빛나는 호이안까지 하루에 세 가지 전혀 다른 세상을 만나요. 길은 전용 기사님께 맡기고, 각 장소를 원하는 속도로 즐기기만 하면 돼요. 중간에 재미있는 바구니배 체험과 현지 이야기도 함께해요. 호이안에 등불이 켜질 무렵 마무리되는 알찬 하루예요.",
    },
    stops: [
      {
        name: { en: "Marble Mountains", vi: "Ngũ Hành Sơn", ko: "오행산(마블마운틴)" },
        text: {
          en: "Climb among caves and pagodas inside the five sacred peaks, with views over the coast.",
          vi: "Khám phá hang động và chùa chiền giữa năm ngọn núi thiêng, ngắm nhìn bờ biển.",
          ko: "다섯 봉우리 속 동굴과 사원을 오르며 해안 풍경을 감상해요.",
        },
      },
      {
        name: { en: "My Son Sanctuary", vi: "Thánh địa Mỹ Sơn", ko: "미선 유적" },
        text: {
          en: "Walk through the ancient Cham temple towers in a peaceful jungle valley.",
          vi: "Dạo bước giữa những tháp Chăm cổ trong thung lũng rừng yên bình.",
          ko: "고요한 정글 계곡 속 고대 참파 사원 탑 사이를 걸어요.",
        },
      },
      {
        name: { en: "Basket boat ride", vi: "Trải nghiệm thuyền thúng", ko: "바구니배 체험" },
        text: {
          en: "Spin through the water coconut palms in a traditional round bamboo boat.",
          vi: "Ngồi thuyền thúng tre truyền thống xoay vòng giữa rừng dừa nước.",
          ko: "전통 대나무 바구니배를 타고 코코넛 숲 사이를 빙글빙글 누벼요.",
        },
      },
      {
        name: { en: "Hoi An Ancient Town", vi: "Phố cổ Hội An", ko: "호이안 올드타운" },
        text: {
          en: "Explore the Japanese Covered Bridge and old houses, then enjoy the lanterns as evening falls.",
          vi: "Tham quan Chùa Cầu và nhà cổ, rồi ngắm phố đèn lồng khi chiều tối.",
          ko: "내원교(일본교)와 옛 가옥을 둘러보고, 저녁이 되면 등불 거리를 즐겨요.",
        },
      },
    ],
    bestFor: [
      { en: "History lovers", vi: "Người yêu lịch sử", ko: "역사 애호가" },
      { en: "Photo lovers", vi: "Người mê chụp ảnh", ko: "인생샷을 원하는 분" },
      { en: "Families", vi: "Gia đình", ko: "가족 여행" },
    ],
    destinations: ["marble-mountains", "my-son", "hoi-an"],
  },
  bana: {
    overview: {
      en: "Escape the heat for a day in the mountains above Da Nang. Ride the long cable car up through the clouds, walk the famous Golden Bridge and wander the French Village. Your private driver takes you there early and waits to bring you back whenever you are ready. A great day for families and anyone who loves a dramatic view.",
      vi: "Tạm biệt cái nóng với một ngày trên núi cao phía trên Đà Nẵng. Đi cáp treo xuyên mây, dạo bước trên Cầu Vàng nổi tiếng và thong thả khám phá Làng Pháp. Tài xế riêng đưa bạn đi từ sớm và đón bạn về bất cứ khi nào bạn sẵn sàng. Một ngày tuyệt vời cho gia đình và những ai yêu cảnh đẹp hùng vĩ.",
      ko: "다낭 위 산속에서 하루 동안 더위를 피해 보세요. 긴 케이블카를 타고 구름 위로 올라 골든브릿지를 걷고, 프렌치 빌리지를 여유롭게 거닐어요. 전용 기사님이 아침 일찍 모셔다드리고, 준비되시면 언제든 다시 모셔 와요. 가족 여행객과 웅장한 풍경을 좋아하는 분께 딱 맞는 하루예요.",
    },
    stops: [
      {
        name: { en: "Hotel pickup", vi: "Đón tại khách sạn", ko: "호텔 픽업" },
        text: {
          en: "An early start from your hotel to reach the mountain before the crowds.",
          vi: "Khởi hành sớm từ khách sạn để lên núi trước giờ đông khách.",
          ko: "붐비기 전에 도착하도록 호텔에서 일찍 출발해요.",
        },
      },
      {
        name: { en: "Cable car ride", vi: "Cáp treo Bà Nà", ko: "바나힐 케이블카" },
        text: {
          en: "Glide over forest and waterfalls up to the summit.",
          vi: "Lướt qua rừng xanh và thác nước để lên đỉnh núi.",
          ko: "숲과 폭포 위를 지나 정상까지 올라가요.",
        },
      },
      {
        name: { en: "Golden Bridge", vi: "Cầu Vàng", ko: "골든브릿지" },
        text: {
          en: "Walk the bridge held up by giant stone hands and take in the mountain views.",
          vi: "Dạo bước trên cây cầu được nâng bởi đôi bàn tay đá khổng lồ và ngắm núi non.",
          ko: "거대한 돌손이 받치는 다리를 걸으며 산 풍경을 감상해요.",
        },
      },
      {
        name: { en: "French Village & Fantasy Park", vi: "Làng Pháp & Fantasy Park", ko: "프렌치 빌리지 & 판타지 파크" },
        text: {
          en: "Wander European-style streets and gardens, and let the kids enjoy the indoor park.",
          vi: "Dạo quanh phố phường kiểu châu Âu, vườn hoa và để các bé vui chơi ở khu trong nhà.",
          ko: "유럽풍 거리와 정원을 거닐고, 아이들은 실내 놀이공원에서 신나게 놀아요.",
        },
      },
      {
        name: { en: "Return to Da Nang", vi: "Trở về Đà Nẵng", ko: "다낭 복귀" },
        text: {
          en: "Your driver brings you back to your hotel when you are ready.",
          vi: "Tài xế đưa bạn về khách sạn khi bạn sẵn sàng.",
          ko: "원하실 때 기사님이 호텔까지 모셔다드려요.",
        },
      },
    ],
    bestFor: [
      { en: "Families with kids", vi: "Gia đình có trẻ nhỏ", ko: "아이와 함께하는 가족" },
      { en: "Photo lovers", vi: "Người mê chụp ảnh", ko: "인생샷을 원하는 분" },
      { en: "Couples", vi: "Cặp đôi", ko: "커플" },
    ],
    destinations: ["ba-na-hills"],
  },
  hue: {
    overview: {
      en: "A day trip to Vietnam's last royal capital, with one of the country's most beautiful drives along the way. Cross the Hai Van Pass, pause at Lap An Lagoon, then explore Hue's Imperial City, royal tombs and riverside pagoda. Travelling in a private car means comfortable stops for photos, coffee and lunch whenever you like. It is a long day, but one of the most memorable in Central Vietnam.",
      vi: "Chuyến đi trong ngày đến kinh đô cuối cùng của Việt Nam, kèm theo một trong những cung đường đẹp nhất cả nước. Vượt đèo Hải Vân, dừng chân ở đầm Lập An, rồi khám phá Đại Nội, lăng tẩm và ngôi chùa bên sông Hương. Đi xe riêng giúp bạn thoải mái dừng lại chụp ảnh, uống cà phê hay ăn trưa bất cứ lúc nào. Một ngày dài nhưng là một trong những trải nghiệm đáng nhớ nhất ở miền Trung.",
      ko: "베트남에서 손꼽히는 아름다운 드라이브 코스를 따라 마지막 왕조의 수도로 떠나는 당일 여행이에요. 하이번 고개를 넘고 랍안 라군에 잠시 들른 뒤, 후에 왕궁과 황릉, 강변 사원을 둘러봐요. 전용 차량이라 사진, 커피, 점심을 위해 원하는 때에 편하게 멈출 수 있어요. 긴 하루지만 중부 베트남에서 가장 기억에 남는 일정 중 하나예요.",
    },
    stops: [
      {
        name: { en: "Hai Van Pass", vi: "Đèo Hải Vân", ko: "하이번 고개" },
        text: {
          en: "Wind up the coastal mountain road to the old gate at the summit.",
          vi: "Uốn lượn theo cung đường núi ven biển lên đến cổng thành cổ trên đỉnh đèo.",
          ko: "굽이진 해안 산길을 따라 정상의 옛 관문까지 올라가요.",
        },
      },
      {
        name: { en: "Lap An Lagoon", vi: "Đầm Lập An", ko: "랍안 라군" },
        text: {
          en: "A short stop by the calm lagoon near Lang Co, with mountains reflected in the water.",
          vi: "Dừng chân bên đầm nước yên bình gần Lăng Cô, nơi núi in bóng trên mặt nước.",
          ko: "랑꼬 근처 잔잔한 석호에 잠시 들러 물에 비친 산을 감상해요.",
        },
      },
      {
        name: { en: "Hue Imperial City", vi: "Đại Nội Huế", ko: "후에 왕궁" },
        text: {
          en: "Explore the gates, throne halls and courtyards of the Nguyen dynasty.",
          vi: "Khám phá cổng thành, điện thiết triều và sân chầu của triều Nguyễn.",
          ko: "응우옌 왕조의 성문과 옥좌 전각, 안뜰을 둘러봐요.",
        },
      },
      {
        name: { en: "Khai Dinh Tomb", vi: "Lăng Khải Định", ko: "카이딘 황릉" },
        text: {
          en: "Admire the striking blend of Vietnamese and European design and the mosaic interior.",
          vi: "Chiêm ngưỡng sự giao thoa kiến trúc Việt – Âu và nội thất khảm sành sứ.",
          ko: "베트남과 유럽 양식이 어우러진 건축과 모자이크 내부를 감상해요.",
        },
      },
      {
        name: { en: "Thien Mu Pagoda", vi: "Chùa Thiên Mụ", ko: "티엔무 사원" },
        text: {
          en: "Visit Hue's iconic pagoda and its seven-storey tower above the Perfume River.",
          vi: "Viếng ngôi chùa biểu tượng của Huế với tháp bảy tầng bên sông Hương.",
          ko: "흐엉강 위로 솟은 7층 탑이 있는 후에의 상징적인 사원을 방문해요.",
        },
      },
      {
        name: { en: "Incense village", vi: "Làng hương", ko: "향 마을" },
        text: {
          en: "See colourful incense drying in the sun before the drive back to Da Nang.",
          vi: "Ngắm những bó nhang rực rỡ phơi nắng trước khi trở về Đà Nẵng.",
          ko: "햇볕에 말리는 알록달록한 향을 구경한 뒤 다낭으로 돌아와요.",
        },
      },
    ],
    bestFor: [
      { en: "History lovers", vi: "Người yêu lịch sử", ko: "역사 애호가" },
      { en: "Scenic drive fans", vi: "Người thích cung đường đẹp", ko: "드라이브 마니아" },
      { en: "Photo lovers", vi: "Người mê chụp ảnh", ko: "인생샷을 원하는 분" },
    ],
    destinations: ["hai-van-pass", "hue"],
  },
  danang: {
    overview: {
      en: "Get to know Da Nang the easy way, with a local driver who lives here. Head up Son Tra Peninsula to the Lady Buddha at Linh Ung Pagoda, enjoy the coastal views, and relax by the Son Tra marina. Add city highlights like the beach, Han Market or the Pink Cathedral as you wish. A relaxed day that is perfect after a long flight or between bigger trips.",
      vi: "Làm quen với Đà Nẵng một cách nhẹ nhàng cùng tài xế là người địa phương. Lên bán đảo Sơn Trà viếng tượng Phật Bà ở chùa Linh Ứng, ngắm biển và thư giãn bên bến du thuyền Sơn Trà. Bạn có thể thêm các điểm trong thành phố như biển, chợ Hàn hay Nhà thờ Con Gà tùy ý. Một ngày thư thả, lý tưởng sau chuyến bay dài hoặc xen giữa những hành trình xa.",
      ko: "다낭에 사는 현지 기사님과 함께 편하게 다낭을 알아가는 하루예요. 선짜 반도에 올라 린응사의 해수관음상(레이디 붓다)을 만나고, 해안 풍경을 감상한 뒤 선짜 마리나에서 쉬어 가요. 해변, 한시장, 핑크 성당 같은 시내 명소도 원하시는 대로 더할 수 있어요. 긴 비행 후나 장거리 일정 사이에 딱 좋은 여유로운 코스예요.",
    },
    stops: [
      {
        name: { en: "Linh Ung Pagoda & Lady Buddha", vi: "Chùa Linh Ứng & tượng Phật Bà", ko: "린응사 & 해수관음상(레이디 붓다)" },
        text: {
          en: "Visit the peaceful pagoda and the tall white statue overlooking the bay.",
          vi: "Viếng ngôi chùa thanh tịnh và pho tượng trắng cao lớn hướng ra vịnh.",
          ko: "평화로운 사원과 만을 내려다보는 거대한 하얀 관음상을 만나요.",
        },
      },
      {
        name: { en: "Son Tra Peninsula drive", vi: "Cung đường bán đảo Sơn Trà", ko: "선짜 반도 드라이브" },
        text: {
          en: "Wind along forest roads with stops at scenic viewpoints over the sea.",
          vi: "Men theo những con đường rừng, dừng lại ở các điểm ngắm biển.",
          ko: "숲길을 따라 달리며 바다 전망 포인트에서 잠시 쉬어 가요.",
        },
      },
      {
        name: { en: "Son Tra marina", vi: "Bến du thuyền Sơn Trà", ko: "선짜 마리나" },
        text: {
          en: "Relax by the water with a drink and watch the boats.",
          vi: "Thư giãn bên bờ nước với đồ uống và ngắm thuyền bè.",
          ko: "바닷가에서 음료와 함께 배들을 바라보며 쉬어요.",
        },
      },
      {
        name: { en: "Da Nang city highlights", vi: "Điểm nổi bật trong thành phố", ko: "다낭 시내 명소" },
        text: {
          en: "Optional stops such as My Khe Beach, Han Market, the Pink Cathedral or the Dragon Bridge.",
          vi: "Tùy chọn ghé biển Mỹ Khê, chợ Hàn, Nhà thờ Con Gà hoặc cầu Rồng.",
          ko: "미케 비치, 한시장, 핑크 성당, 용다리 등을 원하시면 들를 수 있어요.",
        },
      },
    ],
    bestFor: [
      { en: "First day in Da Nang", vi: "Ngày đầu ở Đà Nẵng", ko: "다낭 첫날" },
      { en: "Relaxed travellers", vi: "Người thích đi thong thả", ko: "여유로운 여행을 원하는 분" },
      { en: "Families", vi: "Gia đình", ko: "가족 여행" },
    ],
    destinations: ["son-tra", "da-nang"],
  },
  airport: {
    overview: {
      en: "Start or end your trip simply, with a private car waiting just for you. Your local driver takes you directly between Da Nang Airport and your hotel in Da Nang, Hoi An or elsewhere in the region. Choose a 4, 7 or 16-seat car to fit your group and luggage. Just send us your details on WhatsApp or Zalo and we will arrange the rest.",
      vi: "Bắt đầu hoặc kết thúc chuyến đi thật nhẹ nhàng với xe riêng dành cho bạn. Tài xế địa phương đưa bạn đi thẳng giữa sân bay Đà Nẵng và khách sạn ở Đà Nẵng, Hội An hay các nơi khác trong khu vực. Chọn xe 4, 7 hoặc 16 chỗ phù hợp với số người và hành lý. Chỉ cần gửi thông tin qua WhatsApp hoặc Zalo, chúng tôi sẽ lo phần còn lại.",
      ko: "나만을 위한 전용 차량으로 여행의 시작과 끝을 간편하게 해결하세요. 현지 기사님이 다낭 공항과 다낭, 호이안 등 지역 내 호텔 사이를 바로 연결해 드려요. 인원과 짐에 맞춰 4인승, 7인승, 16인승 차량 중 선택할 수 있어요. WhatsApp이나 Zalo로 정보만 보내 주시면 나머지는 저희가 준비할게요.",
    },
    stops: [
      {
        name: { en: "Share your flight & hotel details", vi: "Gửi thông tin chuyến bay & khách sạn", ko: "항공편 & 호텔 정보 전달" },
        text: {
          en: "Message us on WhatsApp or Zalo with your flight, hotel and number of passengers.",
          vi: "Nhắn cho chúng tôi qua WhatsApp hoặc Zalo về chuyến bay, khách sạn và số người.",
          ko: "WhatsApp이나 Zalo로 항공편, 호텔, 인원수를 알려 주세요.",
        },
      },
      {
        name: { en: "Get your personal quote", vi: "Nhận báo giá riêng", ko: "맞춤 견적 받기" },
        text: {
          en: "We confirm the car size and send you a personal price. No deposit needed.",
          vi: "Chúng tôi xác nhận loại xe và gửi báo giá riêng cho bạn. Không cần đặt cọc.",
          ko: "차량 크기를 확정하고 맞춤 견적을 보내 드려요. 예약금은 필요 없어요.",
        },
      },
      {
        name: { en: "Your driver meets you", vi: "Tài xế đón bạn", ko: "기사님과 만남" },
        text: {
          en: "Your driver meets you at the airport or your hotel at the arranged time.",
          vi: "Tài xế gặp bạn tại sân bay hoặc khách sạn vào thời gian đã hẹn.",
          ko: "약속한 시간에 공항이나 호텔에서 기사님을 만나요.",
        },
      },
      {
        name: { en: "Private ride to your destination", vi: "Xe riêng đưa bạn đến nơi", ko: "목적지까지 전용 이동" },
        text: {
          en: "Relax in your private car all the way to your hotel or the airport.",
          vi: "Thư giãn trên xe riêng suốt hành trình đến khách sạn hoặc sân bay.",
          ko: "호텔이나 공항까지 전용 차량에서 편안하게 이동해요.",
        },
      },
    ],
    bestFor: [
      { en: "Families with luggage", vi: "Gia đình nhiều hành lý", ko: "짐이 많은 가족" },
      { en: "Late or early flights", vi: "Chuyến bay sớm hoặc muộn", ko: "이른 아침·늦은 밤 항공편" },
      { en: "Groups up to 16", vi: "Nhóm đến 16 người", ko: "최대 16인 단체" },
    ],
    destinations: ["da-nang", "hoi-an"],
  },
  "private-car": {
    overview: {
      en: "Your own car and local driver, for as long as you need. Use it for a day of sightseeing, a transfer between Da Nang, Hoi An and Hue, or simply to get around at your own pace. Choose a 4, 7 or 16-seat car, and plan the route together with your driver. It is the most flexible way to see Central Vietnam.",
      vi: "Xe riêng và tài xế địa phương, theo thời gian bạn cần. Dùng cho một ngày tham quan, di chuyển giữa Đà Nẵng, Hội An và Huế, hay đơn giản là đi lại theo nhịp riêng của bạn. Chọn xe 4, 7 hoặc 16 chỗ và cùng tài xế lên lộ trình. Đây là cách linh hoạt nhất để khám phá miền Trung.",
      ko: "필요한 만큼 이용하는 나만의 차량과 현지 기사님이에요. 하루 관광, 다낭·호이안·후에 사이 이동, 또는 내 속도대로 돌아다니는 데 자유롭게 활용하세요. 4인승, 7인승, 16인승 차량 중 선택하고, 기사님과 함께 동선을 정할 수 있어요. 중부 베트남을 가장 자유롭게 여행하는 방법이에요.",
    },
    stops: [
      {
        name: { en: "Tell us your plans", vi: "Cho chúng tôi biết kế hoạch", ko: "여행 계획 알려 주기" },
        text: {
          en: "Share your dates, group size and the places you would like to go.",
          vi: "Gửi ngày đi, số người và những nơi bạn muốn đến.",
          ko: "날짜와 인원, 가고 싶은 곳을 알려 주세요.",
        },
      },
      {
        name: { en: "Choose your car", vi: "Chọn loại xe", ko: "차량 선택" },
        text: {
          en: "Pick a 4, 7 or 16-seat car and receive a personal quote.",
          vi: "Chọn xe 4, 7 hoặc 16 chỗ và nhận báo giá riêng.",
          ko: "4인승, 7인승, 16인승 중 선택하고 맞춤 견적을 받아요.",
        },
      },
      {
        name: { en: "Your driver meets you", vi: "Tài xế đón bạn", ko: "기사님과 만남" },
        text: {
          en: "Your driver picks you up at your hotel or chosen meeting point.",
          vi: "Tài xế đón bạn tại khách sạn hoặc điểm hẹn bạn chọn.",
          ko: "호텔이나 원하시는 장소에서 기사님이 픽업해요.",
        },
      },
      {
        name: { en: "Travel at your own pace", vi: "Đi theo nhịp của bạn", ko: "내 속도대로 여행" },
        text: {
          en: "Stop where you like and change plans along the way. Pay on the last day.",
          vi: "Dừng ở bất cứ đâu bạn thích và thay đổi kế hoạch trên đường. Thanh toán vào ngày cuối.",
          ko: "원하는 곳에서 멈추고 일정도 자유롭게 바꿀 수 있어요. 결제는 마지막 날에 해요.",
        },
      },
    ],
    bestFor: [
      { en: "Independent travellers", vi: "Khách tự túc", ko: "자유여행객" },
      { en: "Families & groups", vi: "Gia đình & nhóm bạn", ko: "가족 & 단체" },
      { en: "Transfers between cities", vi: "Di chuyển liên tỉnh", ko: "도시 간 이동" },
    ],
    destinations: ["da-nang", "hoi-an", "hue"],
  },
  custom: {
    overview: {
      en: "Have something special in mind, or not sure where to start? We will design a private trip around your interests, pace and travel dates. Mix heritage, nature, beaches and food in whatever order suits you, from a single day to several. You get a personal quote, no deposit, and you pay on the last day.",
      vi: "Bạn có ý tưởng riêng hoặc chưa biết bắt đầu từ đâu? Chúng tôi sẽ thiết kế chuyến đi riêng theo sở thích, nhịp độ và lịch trình của bạn. Kết hợp di sản, thiên nhiên, biển và ẩm thực theo cách bạn muốn, từ một ngày đến nhiều ngày. Bạn nhận báo giá riêng, không cần đặt cọc và thanh toán vào ngày cuối.",
      ko: "생각해 둔 일정이 있거나 어디서부터 시작할지 막막하신가요? 관심사와 여행 속도, 날짜에 맞춰 나만의 프라이빗 여행을 설계해 드려요. 유적, 자연, 해변, 미식을 원하는 순서대로, 하루부터 여러 날까지 자유롭게 조합할 수 있어요. 맞춤 견적으로 안내하며, 예약금 없이 마지막 날 결제하시면 돼요.",
    },
    stops: [
      {
        name: { en: "Share your wishes", vi: "Chia sẻ mong muốn", ko: "원하는 여행 이야기하기" },
        text: {
          en: "Tell us your dates, group, interests and anything you would love to see.",
          vi: "Cho chúng tôi biết ngày đi, nhóm của bạn, sở thích và những nơi bạn muốn đến.",
          ko: "날짜와 일행, 관심사, 꼭 보고 싶은 곳을 알려 주세요.",
        },
      },
      {
        name: { en: "We suggest an itinerary", vi: "Chúng tôi gợi ý lịch trình", ko: "일정 제안" },
        text: {
          en: "Receive a personalized plan with a suitable car and a personal quote.",
          vi: "Nhận lịch trình riêng kèm loại xe phù hợp và báo giá riêng.",
          ko: "적합한 차량과 맞춤 견적이 포함된 일정을 받아 보세요.",
        },
      },
      {
        name: { en: "Fine-tune together", vi: "Cùng nhau điều chỉnh", ko: "함께 다듬기" },
        text: {
          en: "Adjust stops and timing on WhatsApp or Zalo until it feels just right.",
          vi: "Điều chỉnh điểm đến và thời gian qua WhatsApp hoặc Zalo cho đến khi thật ưng ý.",
          ko: "WhatsApp이나 Zalo로 방문지와 시간을 마음에 들 때까지 조정해요.",
        },
      },
      {
        name: { en: "Enjoy your private trip", vi: "Tận hưởng chuyến đi riêng", ko: "프라이빗 여행 즐기기" },
        text: {
          en: "Travel with your local driver, stay flexible along the way, and pay on the last day.",
          vi: "Khởi hành cùng tài xế địa phương, linh hoạt trên đường đi và thanh toán vào ngày cuối.",
          ko: "현지 기사님과 함께 자유롭게 여행하고, 결제는 마지막 날에 해요.",
        },
      },
    ],
    bestFor: [
      { en: "Special occasions", vi: "Dịp đặc biệt", ko: "특별한 기념 여행" },
      { en: "Repeat visitors", vi: "Khách quay lại", ko: "재방문 여행객" },
      { en: "Multi-generation families", vi: "Gia đình nhiều thế hệ", ko: "3대 가족 여행" },
    ],
    destinations: ["hoi-an", "ba-na-hills", "hue", "da-nang", "my-son", "hai-van-pass", "marble-mountains", "son-tra"],
  },
};

/** Customer routes take precedence over the older sample itineraries. */
export const tourDetails: Record<string, TourDetail> = {
  ...defaultTourDetails,
  ...Object.fromEntries(customerTours.map((tour) => [tour.id, {
    overview: tour.overview, stops: tour.stops, bestFor: customerBestFor, destinations: tour.destinations,
  }])),
};
