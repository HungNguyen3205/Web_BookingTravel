export type L3 = { en: string; vi: string; ko: string };

export type DestinationTag = "heritage" | "nature" | "beach" | "culture" | "food" | "adventure";

export type Destination = {
  slug: string;
  name: L3;
  tagline: L3;
  intro: L3;
  story: L3;
  highlights: { title: L3; text: L3 }[];
  photoSpots: L3[];
  bestTime: L3;
  duration: L3;
  distance: { km: number; minutes: number };
  image: string;
  tours: string[];
  tags: DestinationTag[];
};

export const destinations: Destination[] = [
  {
    slug: "hoi-an",
    name: { en: "Hoi An Ancient Town", vi: "Phố cổ Hội An", ko: "호이안 올드타운" },
    tagline: {
      en: "Lantern-lit lanes and centuries of trading-port charm",
      vi: "Phố đèn lồng lung linh và hồn cảng thị trăm năm",
      ko: "등불이 밝히는 골목, 수백 년 무역항의 낭만",
    },
    intro: {
      en: "A UNESCO-listed riverside town of yellow merchant houses, old temples and glowing silk lanterns. Hoi An is at its most magical in the late afternoon and evening.",
      vi: "Thị trấn ven sông được UNESCO công nhận, với những ngôi nhà vàng cổ kính, đền chùa xưa và đèn lồng lung linh. Hội An đẹp nhất vào chiều muộn và buổi tối.",
      ko: "노란 상점 가옥과 오래된 사당, 은은한 비단 등불이 어우러진 유네스코 세계유산 강변 마을이에요. 호이안은 늦은 오후부터 저녁까지가 가장 아름다워요.",
    },
    story: {
      en: "Between the 16th and 19th centuries, Hoi An was one of Southeast Asia's busiest trading ports, where Japanese, Chinese and European merchants came to trade silk, ceramics and spices. When the Thu Bon River silted up and trade moved elsewhere, the town was left almost untouched by time. Today its wooden shophouses, family chapels and assembly halls still stand much as they did, which is why UNESCO listed it as a World Heritage Site in 1999. As the sun sets, hundreds of lanterns light up and small boats float candles on the river. Walking these lanes with a local who knows the stories behind them is the best way to feel the town's soul.",
      vi: "Từ thế kỷ 16 đến thế kỷ 19, Hội An là một trong những thương cảng sầm uất nhất Đông Nam Á, nơi thương nhân Nhật Bản, Trung Hoa và châu Âu đến buôn bán tơ lụa, gốm sứ và hương liệu. Khi sông Thu Bồn bị bồi lắng và giao thương dịch chuyển, phố cổ gần như được thời gian giữ nguyên vẹn. Những dãy nhà gỗ, nhà thờ tộc và hội quán đến nay vẫn còn gần như xưa, nhờ đó Hội An được UNESCO công nhận là Di sản Thế giới năm 1999. Khi hoàng hôn buông xuống, hàng trăm chiếc đèn lồng bừng sáng và những chiếc thuyền nhỏ thả hoa đăng trên sông. Dạo bước cùng một người địa phương hiểu từng câu chuyện là cách tuyệt vời nhất để cảm nhận hồn phố.",
      ko: "16세기부터 19세기까지 호이안은 동남아시아에서 손꼽히는 무역항으로, 일본·중국·유럽 상인들이 비단과 도자기, 향신료를 거래하던 곳이었어요. 투본강에 토사가 쌓이며 무역의 중심이 옮겨 가자, 마을은 시간이 멈춘 듯 옛 모습을 그대로 간직하게 되었어요. 목조 상점 가옥과 가문 사당, 화교 회관이 지금도 거의 그대로 남아 있어 1999년 유네스코 세계유산으로 등재되었답니다. 해가 지면 수백 개의 등불이 켜지고, 강 위에는 작은 배들이 소원 등불을 띄워요. 골목마다 숨은 이야기를 아는 현지인과 함께 걸으면 호이안의 진짜 매력을 느낄 수 있어요.",
    },
    highlights: [
      {
        title: { en: "Japanese Covered Bridge", vi: "Chùa Cầu", ko: "내원교(일본교)" },
        text: {
          en: "The town's most famous landmark, traditionally said to have been built by Japanese merchants in the late 16th century. It is also the symbol printed on Vietnam's 20,000-dong note.",
          vi: "Biểu tượng nổi tiếng nhất của phố cổ, theo truyền thuyết do thương nhân Nhật Bản xây dựng vào cuối thế kỷ 16. Hình ảnh Chùa Cầu còn được in trên tờ tiền 20.000 đồng.",
          ko: "호이안을 대표하는 상징으로, 16세기 말 일본 상인들이 세웠다고 전해져요. 베트남 2만 동 지폐에도 그려져 있어요.",
        },
      },
      {
        title: { en: "Old merchant houses", vi: "Nhà cổ thương nhân", ko: "옛 상인 가옥" },
        text: {
          en: "Step inside centuries-old wooden homes such as Tan Ky House, where families still live among carved beams and antique furniture.",
          vi: "Ghé thăm những ngôi nhà gỗ hàng trăm năm tuổi như nhà cổ Tấn Ký, nơi các gia đình vẫn sinh sống giữa những xà gỗ chạm khắc và đồ cổ.",
          ko: "떤끼 고가처럼 수백 년 된 목조 가옥에 들어가 보세요. 정교한 조각 기둥과 고가구 사이에서 지금도 가족들이 살고 있어요.",
        },
      },
      {
        title: { en: "Lanterns on the Thu Bon River", vi: "Đèn hoa đăng trên sông Thu Bồn", ko: "투본강 소원 등불" },
        text: {
          en: "At dusk, take a small wooden boat and release a paper lantern onto the river for good luck.",
          vi: "Khi chiều tối, ngồi thuyền gỗ nhỏ và thả một chiếc đèn hoa đăng xuống sông để cầu may.",
          ko: "해 질 무렵 작은 나무배를 타고 강 위에 소원 등불을 띄워 보세요.",
        },
      },
      {
        title: { en: "Hoi An street food", vi: "Ẩm thực đường phố Hội An", ko: "호이안 길거리 음식" },
        text: {
          en: "Taste local specialities like cao lau noodles, banh mi and white rose dumplings. Your driver can point you to the places locals love.",
          vi: "Thưởng thức đặc sản như cao lầu, bánh mì và bánh bao bánh vạc. Tài xế có thể gợi ý những quán người địa phương yêu thích.",
          ko: "까오러우 국수, 반미, 화이트 로즈 만두 같은 현지 별미를 맛보세요. 기사님이 현지인 단골집을 추천해 드릴 수 있어요.",
        },
      },
    ],
    photoSpots: [
      { en: "Yellow walls and bougainvillea in the old quarter", vi: "Bức tường vàng và hoa giấy trong phố cổ", ko: "노란 벽과 부겐빌레아 골목" },
      { en: "Lantern streets after sunset", vi: "Phố đèn lồng sau hoàng hôn", ko: "해 진 뒤 등불 거리" },
      { en: "Riverside boats on the Thu Bon at dusk", vi: "Thuyền bên sông Thu Bồn lúc chạng vạng", ko: "해 질 녘 투본강 나룻배" },
    ],
    bestTime: {
      en: "February–May; late afternoon to evening",
      vi: "Tháng 2–5; chiều muộn đến tối",
      ko: "2~5월, 늦은 오후부터 저녁",
    },
    duration: { en: "Half day to full day", vi: "Nửa ngày đến cả ngày", ko: "반나절~하루" },
    distance: { km: 30, minutes: 45 },
    image: "places/hoi-an.jpg",
    tours: ["heritage", "5-day", "custom"],
    tags: ["heritage", "culture", "food"],
  },
  {
    slug: "ba-na-hills",
    name: { en: "Ba Na Hills & Golden Bridge", vi: "Bà Nà Hills & Cầu Vàng", ko: "바나힐 & 골든브릿지" },
    tagline: {
      en: "Walk among the clouds on the famous Golden Bridge",
      vi: "Dạo bước giữa mây trời trên Cầu Vàng nổi tiếng",
      ko: "구름 위를 걷는 듯한 골든브릿지",
    },
    intro: {
      en: "A mountain-top resort high above Da Nang, home to the iconic Golden Bridge held up by giant stone hands. Cool air, a long cable car ride and a French-style village make it a full day out.",
      vi: "Khu nghỉ dưỡng trên đỉnh núi cao phía trên Đà Nẵng, nơi có Cầu Vàng nổi tiếng được nâng đỡ bởi đôi bàn tay đá khổng lồ. Không khí mát mẻ, tuyến cáp treo dài và ngôi làng kiểu Pháp tạo nên một ngày trọn vẹn.",
      ko: "다낭 위 높은 산꼭대기에 자리한 리조트로, 거대한 돌손이 받치고 있는 골든브릿지로 유명해요. 시원한 공기와 긴 케이블카, 프랑스풍 마을까지 하루 종일 즐길 거리가 가득해요.",
    },
    story: {
      en: "In the early 20th century, French settlers built a hill station on Ba Na mountain to escape the summer heat of the lowlands. At around 1,400 metres above sea level, the air up here is noticeably cooler, and the weather can change from sunshine to drifting cloud within minutes. Today a long cable car carries visitors over thick forest to the summit, where a French-style village, gardens and pagodas await. Since opening in 2018, the Golden Bridge, cradled by two enormous moss-covered hands, has become one of Vietnam's most photographed sights. Arriving early helps you enjoy it before the crowds.",
      vi: "Đầu thế kỷ 20, người Pháp xây dựng khu nghỉ mát trên núi Bà Nà để tránh cái nóng mùa hè ở đồng bằng. Ở độ cao khoảng 1.400 mét so với mực nước biển, không khí nơi đây mát hơn rõ rệt và thời tiết có thể chuyển từ nắng sang mây mù chỉ trong vài phút. Ngày nay, tuyến cáp treo dài đưa du khách băng qua rừng xanh lên đỉnh núi, nơi có làng Pháp, vườn hoa và chùa chiền. Từ khi khánh thành năm 2018, Cầu Vàng với đôi bàn tay khổng lồ phủ rêu đã trở thành một trong những điểm đến được chụp ảnh nhiều nhất Việt Nam. Đến sớm sẽ giúp bạn tận hưởng trọn vẹn trước khi đông khách.",
      ko: "20세기 초, 프랑스인들은 저지대의 무더위를 피하기 위해 바나산에 휴양지를 만들었어요. 해발 약 1,400m에 자리해 공기가 확연히 시원하고, 맑던 하늘이 몇 분 만에 구름으로 뒤덮이기도 해요. 지금은 긴 케이블카가 울창한 숲 위를 지나 정상까지 데려다주고, 그곳에는 프렌치 빌리지와 정원, 사원이 기다리고 있어요. 2018년 문을 연 골든브릿지는 이끼 낀 거대한 두 손이 다리를 받치고 있는 모습으로 베트남에서 가장 많이 사진에 담기는 명소가 되었어요. 아침 일찍 도착하면 붐비기 전에 여유롭게 즐길 수 있어요.",
    },
    highlights: [
      {
        title: { en: "Golden Bridge", vi: "Cầu Vàng", ko: "골든브릿지" },
        text: {
          en: "A golden walkway held up by two giant stone hands, with sweeping views over the mountains on a clear day.",
          vi: "Cây cầu vàng được nâng đỡ bởi đôi bàn tay đá khổng lồ, mở ra khung cảnh núi non hùng vĩ vào ngày quang đãng.",
          ko: "거대한 두 돌손이 받치고 있는 황금빛 다리로, 맑은 날에는 산맥이 시원하게 펼쳐져요.",
        },
      },
      {
        title: { en: "Cable car ride", vi: "Cáp treo Bà Nà", ko: "바나힐 케이블카" },
        text: {
          en: "Glide over dense forest and waterfalls on one of the longest cable car lines in the region.",
          vi: "Lướt trên những cánh rừng rậm và thác nước bằng một trong những tuyến cáp treo dài nhất khu vực.",
          ko: "이 지역에서 손꼽히게 긴 케이블카를 타고 울창한 숲과 폭포 위를 지나가요.",
        },
      },
      {
        title: { en: "French Village", vi: "Làng Pháp", ko: "프렌치 빌리지" },
        text: {
          en: "Cobbled squares, a stone church and European-style façades that feel a world away from tropical Vietnam.",
          vi: "Quảng trường lát đá, nhà thờ và những dãy nhà kiểu châu Âu mang lại cảm giác như đang ở một thế giới khác.",
          ko: "돌길 광장과 성당, 유럽풍 건물이 늘어서 있어 열대의 베트남과는 전혀 다른 분위기예요.",
        },
      },
      {
        title: { en: "Fantasy Park & gardens", vi: "Fantasy Park & vườn hoa", ko: "판타지 파크 & 정원" },
        text: {
          en: "An indoor amusement area for families, plus flower gardens and hilltop pagodas to explore at your own pace.",
          vi: "Khu vui chơi trong nhà dành cho gia đình, cùng vườn hoa và chùa trên đỉnh núi để bạn thong thả khám phá.",
          ko: "가족이 함께 즐기는 실내 놀이공원과 꽃 정원, 산 정상의 사원을 여유롭게 둘러볼 수 있어요.",
        },
      },
    ],
    photoSpots: [
      { en: "The giant hands of the Golden Bridge", vi: "Đôi bàn tay khổng lồ của Cầu Vàng", ko: "골든브릿지 거대한 손" },
      { en: "French Village square and church", vi: "Quảng trường và nhà thờ Làng Pháp", ko: "프렌치 빌리지 광장과 성당" },
      { en: "Cable car window above the clouds", vi: "Khung cửa cáp treo trên mây", ko: "구름 위 케이블카 창가" },
    ],
    bestTime: {
      en: "Early morning; drier months February–August",
      vi: "Sáng sớm; mùa khô tháng 2–8",
      ko: "이른 아침, 건기인 2~8월",
    },
    duration: { en: "Full day", vi: "Cả ngày", ko: "하루" },
    distance: { km: 40, minutes: 50 },
    image: "places/ba-na-hills.jpg",
    tours: ["bana", "5-day", "custom"],
    tags: ["nature", "adventure"],
  },
  {
    slug: "hue",
    name: { en: "Hue Imperial City", vi: "Cố đô Huế", ko: "후에 왕궁" },
    tagline: {
      en: "The last royal capital of Vietnam, by the Perfume River",
      vi: "Kinh đô cuối cùng của Việt Nam bên dòng sông Hương",
      ko: "흐엉강이 흐르는 베트남 마지막 왕조의 수도",
    },
    intro: {
      en: "Hue was the seat of the Nguyen emperors and is full of palaces, royal tombs and quiet pagodas. A day here is a journey into Vietnam's imperial past.",
      vi: "Huế từng là kinh đô của các vua triều Nguyễn, với cung điện, lăng tẩm và những ngôi chùa thanh tịnh. Một ngày ở Huế là hành trình trở về quá khứ vương triều của Việt Nam.",
      ko: "후에는 응우옌 왕조 황제들이 머물던 수도로, 궁궐과 황릉, 고즈넉한 사원이 가득해요. 이곳에서의 하루는 베트남 왕조 시대로 떠나는 시간 여행이에요.",
    },
    story: {
      en: "From 1802 to 1945, Hue was the capital of the Nguyen dynasty, Vietnam's last royal family. Behind thick citadel walls lies the Imperial City, with its grand gates, throne halls and the once-forbidden inner palace. Along the Perfume River and in the surrounding hills, emperors built elaborate tombs, each reflecting its owner's personality and taste. Many buildings were damaged during the 20th century, but careful restoration continues, and the Complex of Hue Monuments is a UNESCO World Heritage Site. Combined with a drive over the Hai Van Pass, the journey from Da Nang becomes a highlight in itself.",
      vi: "Từ năm 1802 đến 1945, Huế là kinh đô của triều Nguyễn, vương triều cuối cùng của Việt Nam. Sau những bức tường thành dày là Hoàng thành với cổng lớn, điện thiết triều và Tử Cấm Thành từng là chốn cấm địa. Dọc sông Hương và trên những ngọn đồi xung quanh, các vị vua xây dựng lăng tẩm công phu, mỗi lăng mang dấu ấn riêng của chủ nhân. Nhiều công trình bị hư hại trong thế kỷ 20 nhưng vẫn đang được trùng tu cẩn thận, và Quần thể Di tích Cố đô Huế là Di sản Thế giới được UNESCO công nhận. Kết hợp vượt đèo Hải Vân, hành trình từ Đà Nẵng ra Huế tự nó đã là một trải nghiệm đáng nhớ.",
      ko: "1802년부터 1945년까지 후에는 베트남 마지막 왕조인 응우옌 왕조의 수도였어요. 두꺼운 성벽 안에는 웅장한 성문과 옥좌가 놓인 궁전, 한때 출입이 금지되었던 자금성이 자리하고 있어요. 흐엉강을 따라 주변 언덕에는 황제들이 저마다의 개성과 취향을 담아 지은 화려한 황릉이 남아 있어요. 20세기에 많은 건물이 훼손되었지만 지금도 정성스러운 복원이 이어지고 있으며, 후에 기념물 단지는 유네스코 세계유산으로 등재되어 있어요. 하이번 고개를 넘어가는 드라이브와 함께라면 다낭에서 후에까지 가는 길 자체가 여행의 하이라이트가 돼요.",
    },
    highlights: [
      {
        title: { en: "Imperial City", vi: "Đại Nội Huế", ko: "후에 왕궁(다이노이)" },
        text: {
          en: "Enter through the Meridian Gate and explore throne halls, courtyards and royal residences of the Nguyen emperors.",
          vi: "Bước qua Ngọ Môn để khám phá điện Thái Hòa, sân chầu và cung điện của các vua triều Nguyễn.",
          ko: "오문을 지나 응우옌 왕조 황제들의 옥좌 전각과 안뜰, 궁궐을 둘러보세요.",
        },
      },
      {
        title: { en: "Khai Dinh Tomb", vi: "Lăng Khải Định", ko: "카이딘 황릉" },
        text: {
          en: "A hillside tomb blending Vietnamese and European styles, with a dazzling interior decorated in glass and porcelain mosaics.",
          vi: "Lăng mộ trên sườn đồi kết hợp phong cách Việt Nam và châu Âu, nội thất lộng lẫy được khảm sành sứ và thủy tinh.",
          ko: "베트남과 유럽 양식이 어우러진 언덕 위 황릉으로, 유리와 도자기 모자이크로 장식된 내부가 눈부셔요.",
        },
      },
      {
        title: { en: "Thien Mu Pagoda", vi: "Chùa Thiên Mụ", ko: "티엔무 사원" },
        text: {
          en: "Founded in 1601, this riverside pagoda with its seven-storey tower is one of Hue's most beloved symbols.",
          vi: "Được xây dựng năm 1601, ngôi chùa bên sông Hương với tháp Phước Duyên bảy tầng là biểu tượng thân thương của Huế.",
          ko: "1601년에 세워진 강변 사원으로, 7층 푸억주옌 탑은 후에를 상징하는 풍경이에요.",
        },
      },
      {
        title: { en: "Incense village", vi: "Làng hương Thủy Xuân", ko: "향 마을" },
        text: {
          en: "See colourful bundles of incense sticks drying in the sun and learn how they are handmade.",
          vi: "Ngắm những bó nhang đủ màu phơi dưới nắng và tìm hiểu cách làm nhang thủ công.",
          ko: "햇볕 아래 말리는 알록달록한 향 다발을 구경하고, 손으로 향을 만드는 과정을 볼 수 있어요.",
        },
      },
    ],
    photoSpots: [
      { en: "Meridian Gate of the Imperial City", vi: "Ngọ Môn Đại Nội", ko: "후에 왕궁 오문" },
      { en: "Colourful incense bundles in the sun", vi: "Những bó nhang rực rỡ dưới nắng", ko: "햇살 아래 알록달록 향 다발" },
      { en: "Thien Mu tower by the Perfume River", vi: "Tháp Thiên Mụ bên sông Hương", ko: "흐엉강변 티엔무 탑" },
    ],
    bestTime: {
      en: "February–April; mornings are cooler",
      vi: "Tháng 2–4; buổi sáng mát mẻ hơn",
      ko: "2~4월, 시원한 오전",
    },
    duration: { en: "Full day", vi: "Cả ngày", ko: "하루" },
    distance: { km: 100, minutes: 150 },
    image: "places/hue.jpg",
    tours: ["hue", "5-day", "custom"],
    tags: ["heritage", "culture"],
  },
  {
    slug: "da-nang",
    name: { en: "Da Nang City", vi: "Thành phố Đà Nẵng", ko: "다낭 시내" },
    tagline: {
      en: "Golden beaches, river bridges and a city that loves to live outdoors",
      vi: "Biển vàng, những cây cầu bên sông và thành phố sống động",
      ko: "황금빛 해변과 강 위의 다리, 활기 넘치는 해변 도시",
    },
    intro: {
      en: "Da Nang mixes a long sandy coastline with a lively riverside centre full of markets, cafés and seafood. It is the perfect base for exploring Central Vietnam.",
      vi: "Đà Nẵng kết hợp bờ biển cát dài với trung tâm ven sông nhộn nhịp đầy chợ, quán cà phê và hải sản. Đây là điểm xuất phát lý tưởng để khám phá miền Trung.",
      ko: "다낭은 길게 이어진 모래 해변과 시장, 카페, 해산물 식당이 가득한 강변 시내가 어우러진 도시예요. 중부 베트남 여행의 출발점으로 딱이에요.",
    },
    story: {
      en: "Da Nang grew up around a deep natural harbour at the mouth of the Han River, and it has been an important port for centuries. Today it is one of Vietnam's most liveable cities, with wide boulevards, clean beaches and a relaxed pace. By day, locals swim at My Khe Beach early in the morning and shop for fresh produce at Han Market. In the evening, the bridges over the Han River light up, and on weekend nights the Dragon Bridge breathes fire and water. With a local driver, you can see the famous sights and also the small corners only residents know.",
      vi: "Đà Nẵng hình thành quanh một vịnh nước sâu tự nhiên ở cửa sông Hàn và là thương cảng quan trọng từ nhiều thế kỷ. Ngày nay, đây là một trong những thành phố đáng sống nhất Việt Nam, với đại lộ rộng, bãi biển sạch và nhịp sống thư thả. Ban ngày, người dân tắm biển Mỹ Khê từ sáng sớm và đi chợ Hàn mua đồ tươi. Về đêm, những cây cầu trên sông Hàn bừng sáng, và tối cuối tuần cầu Rồng phun lửa, phun nước. Cùng một tài xế địa phương, bạn sẽ thấy cả những điểm nổi tiếng lẫn những góc nhỏ chỉ người bản xứ mới biết.",
      ko: "다낭은 한강 하구의 깊은 천연 항구를 중심으로 발전해 수백 년 동안 중요한 항구 도시였어요. 지금은 넓은 대로와 깨끗한 해변, 여유로운 분위기로 베트남에서 가장 살기 좋은 도시 중 하나로 꼽혀요. 낮에는 현지인들이 이른 아침 미케 비치에서 수영을 하고, 한시장에서 신선한 식재료를 사요. 저녁이 되면 한강 위 다리들이 불을 밝히고, 주말 밤에는 용다리가 불과 물을 뿜어내요. 현지 기사님과 함께라면 유명 명소는 물론 현지인만 아는 작은 골목까지 만날 수 있어요.",
    },
    highlights: [
      {
        title: { en: "My Khe Beach", vi: "Biển Mỹ Khê", ko: "미케 비치" },
        text: {
          en: "A long stretch of soft sand right next to the city, lovely for a sunrise walk or an afternoon swim.",
          vi: "Bãi cát dài mịn ngay sát thành phố, tuyệt vời để dạo bộ ngắm bình minh hay tắm biển buổi chiều.",
          ko: "도심 바로 옆에 펼쳐진 고운 모래 해변으로, 일출 산책이나 오후 해수욕에 좋아요.",
        },
      },
      {
        title: { en: "Dragon Bridge", vi: "Cầu Rồng", ko: "용다리" },
        text: {
          en: "A golden dragon spanning the Han River that lights up every night and breathes fire and water on weekend evenings.",
          vi: "Con rồng vàng vắt ngang sông Hàn, rực sáng mỗi đêm và phun lửa, phun nước vào tối cuối tuần.",
          ko: "한강을 가로지르는 황금빛 용 모양 다리로, 매일 밤 불을 밝히고 주말 저녁에는 불과 물을 뿜어요.",
        },
      },
      {
        title: { en: "Han Market", vi: "Chợ Hàn", ko: "한시장" },
        text: {
          en: "A busy central market for local snacks, dried goods, coffee and souvenirs.",
          vi: "Khu chợ trung tâm nhộn nhịp với đồ ăn vặt, đặc sản khô, cà phê và quà lưu niệm.",
          ko: "현지 간식과 건어물, 커피, 기념품을 살 수 있는 활기찬 시내 중심 시장이에요.",
        },
      },
      {
        title: { en: "Pink Cathedral", vi: "Nhà thờ Con Gà", ko: "핑크 성당(다낭 대성당)" },
        text: {
          en: "Da Nang Cathedral, built in the French era, is known for its pastel-pink façade and rooster weathervane.",
          vi: "Nhà thờ Chính tòa Đà Nẵng xây dựng thời Pháp, nổi bật với màu hồng và chiếc chong chóng hình con gà trên tháp.",
          ko: "프랑스 시대에 지어진 다낭 대성당으로, 분홍빛 외관과 첨탑 위 수탉 풍향계로 유명해요.",
        },
      },
    ],
    photoSpots: [
      { en: "Pink façade of Da Nang Cathedral", vi: "Mặt tiền hồng của Nhà thờ Con Gà", ko: "핑크 성당 정면" },
      { en: "Dragon Bridge lit up at night", vi: "Cầu Rồng lung linh về đêm", ko: "불 밝힌 밤의 용다리" },
      { en: "Sunrise on My Khe Beach", vi: "Bình minh trên biển Mỹ Khê", ko: "미케 비치 일출" },
    ],
    bestTime: {
      en: "March–August for the beach; evenings for the bridges",
      vi: "Tháng 3–8 để tắm biển; buổi tối để ngắm cầu",
      ko: "해변은 3~8월, 다리 야경은 저녁",
    },
    duration: { en: "Half day to full day", vi: "Nửa ngày đến cả ngày", ko: "반나절~하루" },
    distance: { km: 0, minutes: 0 },
    image: "places/da-nang.jpg",
    tours: ["danang", "private-car", "custom"],
    tags: ["beach", "food", "culture"],
  },
  {
    slug: "my-son",
    name: { en: "My Son Sanctuary", vi: "Thánh địa Mỹ Sơn", ko: "미선 유적" },
    tagline: {
      en: "Ancient Cham temples hidden in a jungle valley",
      vi: "Đền tháp Chăm cổ ẩn mình trong thung lũng xanh",
      ko: "정글 계곡에 숨은 고대 참파 왕국의 사원",
    },
    intro: {
      en: "A UNESCO-listed valley of red-brick Hindu temples built by the Champa kingdom. Quiet, mysterious and best visited in the cool of the morning.",
      vi: "Thung lũng đền tháp gạch đỏ của vương quốc Chăm Pa, được UNESCO công nhận là Di sản Thế giới. Tĩnh lặng, huyền bí và đẹp nhất vào buổi sáng mát mẻ.",
      ko: "참파 왕국이 세운 붉은 벽돌 힌두 사원들이 모여 있는 유네스코 세계유산 계곡이에요. 고요하고 신비로우며, 선선한 아침에 방문하기 가장 좋아요.",
    },
    story: {
      en: "For roughly a thousand years, from around the 4th to the 13th century, the kings of Champa built temples in this green valley to honour the Hindu god Shiva. The towers were made of fired brick fitted together so precisely that historians still debate exactly how it was done. Surrounded by mountains, the valley was a sacred religious centre, far from the busy coast. Many temples were badly damaged during the war in the 20th century, yet the surviving towers, carvings and altars still feel deeply atmospheric. My Son was listed as a UNESCO World Heritage Site in 1999, the same year as Hoi An.",
      vi: "Trong khoảng một nghìn năm, từ khoảng thế kỷ 4 đến thế kỷ 13, các vua Chăm Pa đã xây dựng đền tháp trong thung lũng xanh này để thờ thần Shiva của Ấn Độ giáo. Các tháp được xây bằng gạch nung ghép khít đến mức các nhà nghiên cứu vẫn còn tranh luận về kỹ thuật xây dựng. Bao quanh bởi núi non, thung lũng từng là trung tâm tôn giáo linh thiêng, cách xa vùng ven biển. Nhiều đền tháp bị tàn phá nặng nề trong chiến tranh thế kỷ 20, nhưng những ngọn tháp, phù điêu và bệ thờ còn lại vẫn mang vẻ huyền bí sâu lắng. Mỹ Sơn được UNESCO công nhận là Di sản Thế giới năm 1999, cùng năm với Hội An.",
      ko: "약 4세기부터 13세기까지 천 년 가까이, 참파 왕국의 왕들은 이 푸른 계곡에 힌두교 시바 신을 모시는 사원을 세웠어요. 사원은 구운 벽돌을 아주 정교하게 맞물려 쌓아, 정확히 어떻게 지었는지 지금도 학자들 사이에서 의견이 분분해요. 산으로 둘러싸인 이 계곡은 번잡한 해안에서 멀리 떨어진 신성한 종교 중심지였어요. 20세기 전쟁으로 많은 사원이 크게 훼손되었지만, 남아 있는 탑과 조각, 제단은 여전히 깊은 신비로움을 자아내요. 미선 유적은 호이안과 같은 해인 1999년에 유네스코 세계유산으로 등재되었어요.",
    },
    highlights: [
      {
        title: { en: "Red-brick Cham towers", vi: "Tháp gạch Chăm", ko: "붉은 벽돌 참파 탑" },
        text: {
          en: "Admire temple towers built without visible mortar, decorated with fine carvings of deities and dancers.",
          vi: "Chiêm ngưỡng những ngọn tháp gạch gần như không thấy vữa, chạm khắc tinh xảo hình thần linh và vũ nữ.",
          ko: "접착 흔적이 거의 보이지 않는 벽돌 탑과 신과 무희를 새긴 섬세한 조각을 감상해 보세요.",
        },
      },
      {
        title: { en: "Sacred jungle valley", vi: "Thung lũng linh thiêng", ko: "신성한 정글 계곡" },
        text: {
          en: "Walk shaded paths through a peaceful valley ringed by forested mountains.",
          vi: "Dạo trên những lối mòn rợp bóng cây trong thung lũng yên bình giữa núi rừng.",
          ko: "숲으로 둘러싸인 고요한 계곡 속 그늘진 길을 따라 걸어 보세요.",
        },
      },
      {
        title: { en: "Cham sculpture", vi: "Điêu khắc Chăm", ko: "참파 조각" },
        text: {
          en: "Look for lingas, altars and stone reliefs that reveal the Hindu roots of the Champa kingdom.",
          vi: "Tìm hiểu linga, bệ thờ và phù điêu đá thể hiện nguồn gốc Ấn Độ giáo của vương quốc Chăm Pa.",
          ko: "링가와 제단, 돌 부조를 통해 참파 왕국의 힌두교 뿌리를 엿볼 수 있어요.",
        },
      },
      {
        title: { en: "Traditional Cham dance", vi: "Múa Chăm truyền thống", ko: "참족 전통 춤" },
        text: {
          en: "Short performances of traditional Cham dance are often held on site during the day.",
          vi: "Các tiết mục múa Chăm truyền thống thường được biểu diễn tại khu di tích trong ngày.",
          ko: "유적지 안에서 참족 전통 춤 공연이 하루 중 자주 열려요.",
        },
      },
    ],
    photoSpots: [
      { en: "Temple towers framed by jungle", vi: "Tháp cổ giữa rừng xanh", ko: "정글 속 고대 탑" },
      { en: "Carved brick details up close", vi: "Cận cảnh hoa văn gạch chạm khắc", ko: "벽돌 조각 클로즈업" },
      { en: "Soft morning light in the valley", vi: "Nắng sớm dịu nhẹ trong thung lũng", ko: "계곡의 부드러운 아침 햇살" },
    ],
    bestTime: {
      en: "Early morning; February–August",
      vi: "Sáng sớm; tháng 2–8",
      ko: "이른 아침, 2~8월",
    },
    duration: { en: "Half day", vi: "Nửa ngày", ko: "반나절" },
    distance: { km: 70, minutes: 90 },
    image: "places/my-son.jpg",
    tours: ["heritage", "5-day", "custom"],
    tags: ["heritage", "culture", "nature"],
  },
  {
    slug: "hai-van-pass",
    name: { en: "Hai Van Pass", vi: "Đèo Hải Vân", ko: "하이번 고개" },
    tagline: {
      en: "A legendary coastal road between mountains and sea",
      vi: "Cung đường huyền thoại giữa núi và biển",
      ko: "산과 바다 사이를 달리는 전설의 해안 도로",
    },
    intro: {
      en: "One of Vietnam's most scenic drives, winding over the mountains between Da Nang and Hue. Expect sea views, old fortifications and fresh mountain air.",
      vi: "Một trong những cung đường đẹp nhất Việt Nam, uốn lượn qua núi giữa Đà Nẵng và Huế. Bạn sẽ được ngắm biển, di tích cổ và tận hưởng không khí núi trong lành.",
      ko: "다낭과 후에 사이 산줄기를 굽이굽이 넘는, 베트남에서 손꼽히는 절경 드라이브 코스예요. 바다 전망과 옛 요새, 상쾌한 산 공기가 기다리고 있어요.",
    },
    story: {
      en: "Hai Van means 'sea clouds', a fitting name for a pass where mist often rolls in from the ocean and wraps around the peaks. For centuries this mountain spur formed a natural border, and at the summit, at about 500 metres, you can still see the old Hai Van Gate and later fortifications. Since the tunnel opened in 2005, most trucks go underneath, leaving the winding road above to travellers who come for the views. On a clear day you can see Da Nang Bay on one side and the lagoons and fishing villages towards Lang Co on the other. With a private car, you can stop wherever the light is best.",
      vi: "Hải Vân nghĩa là 'mây biển', cái tên rất hợp với con đèo nơi sương mù thường từ biển tràn lên bao phủ các đỉnh núi. Suốt nhiều thế kỷ, dãy núi này là ranh giới tự nhiên, và trên đỉnh đèo ở độ cao khoảng 500 mét vẫn còn Hải Vân Quan cùng các công sự cũ. Từ khi hầm đường bộ thông xe năm 2005, phần lớn xe tải đi dưới hầm, nhường con đèo uốn lượn cho du khách đến ngắm cảnh. Vào ngày trời trong, một bên là vịnh Đà Nẵng, bên kia là đầm phá và làng chài hướng về Lăng Cô. Với xe riêng, bạn có thể dừng lại bất cứ nơi nào có ánh sáng đẹp nhất.",
      ko: "하이번은 '바다 구름'이라는 뜻으로, 바다에서 피어오른 안개가 봉우리를 감싸는 이 고개에 꼭 어울리는 이름이에요. 수백 년 동안 이 산줄기는 자연적인 경계였고, 해발 약 500m 정상에는 옛 하이번 관문과 후대의 요새 흔적이 남아 있어요. 2005년 터널이 개통된 뒤 대부분의 트럭은 터널로 다니고, 굽이진 고갯길은 풍경을 즐기려는 여행자들의 차지가 되었어요. 맑은 날에는 한쪽으로 다낭만이, 반대쪽으로는 랑꼬 방향의 석호와 어촌 마을이 내려다보여요. 전용 차량이라면 빛이 가장 아름다운 곳 어디서든 멈춰 설 수 있어요.",
    },
    highlights: [
      {
        title: { en: "Summit viewpoint", vi: "Điểm ngắm cảnh đỉnh đèo", ko: "정상 전망대" },
        text: {
          en: "Panoramic views over Da Nang Bay, the coastline and the mountains from the top of the pass.",
          vi: "Toàn cảnh vịnh Đà Nẵng, bờ biển và núi non từ đỉnh đèo.",
          ko: "고개 정상에서 다낭만과 해안선, 산줄기가 한눈에 펼쳐져요.",
        },
      },
      {
        title: { en: "Hai Van Gate", vi: "Hải Vân Quan", ko: "하이번 관문" },
        text: {
          en: "An old stone gateway and fortifications that once guarded the road between north and south.",
          vi: "Cổng thành và công sự cổ từng canh giữ con đường nối hai miền.",
          ko: "옛날 남북을 잇는 길을 지키던 돌 관문과 요새 유적이에요.",
        },
      },
      {
        title: { en: "Lap An Lagoon", vi: "Đầm Lập An", ko: "랍안 라군" },
        text: {
          en: "A calm lagoon near Lang Co with oyster farms and mountains reflected in the water.",
          vi: "Đầm nước yên bình gần Lăng Cô với những bãi nuôi hàu và núi in bóng trên mặt nước.",
          ko: "랑꼬 근처의 잔잔한 석호로, 굴 양식장과 물에 비친 산이 그림 같아요.",
        },
      },
      {
        title: { en: "Winding coastal road", vi: "Cung đường ven biển uốn lượn", ko: "굽이치는 해안 도로" },
        text: {
          en: "Hairpin bends, forest and sea views make the drive itself the main attraction.",
          vi: "Những khúc cua tay áo, rừng xanh và biển cả khiến chính chuyến đi trở thành điểm nhấn.",
          ko: "헤어핀 커브와 숲, 바다 풍경 덕분에 드라이브 자체가 하이라이트예요.",
        },
      },
    ],
    photoSpots: [
      { en: "Hai Van Gate at the summit", vi: "Hải Vân Quan trên đỉnh đèo", ko: "정상의 하이번 관문" },
      { en: "Curving road above the sea", vi: "Khúc cua đèo nhìn ra biển", ko: "바다 위 굽은 고갯길" },
      { en: "Mirror reflections on Lap An Lagoon", vi: "Mặt đầm Lập An phản chiếu", ko: "랍안 라군 반영샷" },
    ],
    bestTime: {
      en: "Clear mornings; February–August",
      vi: "Buổi sáng trời trong; tháng 2–8",
      ko: "맑은 오전, 2~8월",
    },
    duration: { en: "1–2 hours (often on the way to Hue)", vi: "1–2 giờ (thường trên đường ra Huế)", ko: "1~2시간(주로 후에 가는 길에)" },
    distance: { km: 30, minutes: 45 },
    image: "places/hai-van-pass.jpg",
    tours: ["hue", "5-day", "custom"],
    tags: ["nature", "adventure"],
  },
  {
    slug: "marble-mountains",
    name: { en: "Marble Mountains", vi: "Ngũ Hành Sơn", ko: "오행산(마블마운틴)" },
    tagline: {
      en: "Caves, pagodas and sea views inside five sacred peaks",
      vi: "Hang động, chùa chiền và biển trời giữa năm ngọn núi thiêng",
      ko: "다섯 봉우리 속 동굴과 사원, 바다 전망",
    },
    intro: {
      en: "Five limestone and marble hills just south of Da Nang, filled with caves, Buddhist shrines and viewpoints. An easy, rewarding stop on the way to Hoi An.",
      vi: "Năm ngọn núi đá vôi và cẩm thạch ngay phía nam Đà Nẵng, với hang động, chùa thờ Phật và điểm ngắm cảnh. Một điểm dừng dễ dàng và đáng giá trên đường đi Hội An.",
      ko: "다낭 남쪽에 솟은 석회암과 대리석으로 된 다섯 봉우리로, 동굴과 불교 사원, 전망대가 곳곳에 있어요. 호이안 가는 길에 들르기 좋은 알찬 명소예요.",
    },
    story: {
      en: "The five hills are named after the five elements: metal, wood, water, fire and earth. The largest, Thuy Son (Water Mountain), is riddled with caves where Buddhist shrines have been tended for generations. Inside Huyen Khong Cave, beams of sunlight fall through openings in the rock onto statues below, creating an unforgettable atmosphere. Stone steps lead to pagodas and lookouts with views over the coast towards Da Nang. At the foot of the mountains, the Non Nuoc stone-carving village keeps alive a craft passed down for generations.",
      vi: "Năm ngọn núi được đặt tên theo ngũ hành: Kim, Mộc, Thủy, Hỏa, Thổ. Ngọn lớn nhất là Thủy Sơn, có nhiều hang động nơi các điện thờ Phật được gìn giữ qua nhiều thế hệ. Trong động Huyền Không, những tia nắng chiếu qua khe đá xuống các pho tượng, tạo nên khung cảnh khó quên. Những bậc đá dẫn lên chùa và các điểm ngắm cảnh nhìn ra bờ biển về phía Đà Nẵng. Dưới chân núi, làng đá mỹ nghệ Non Nước vẫn gìn giữ nghề chạm khắc được truyền qua nhiều đời.",
      ko: "다섯 봉우리는 오행, 즉 금(金)·목(木)·수(水)·화(火)·토(土)에서 이름을 따왔어요. 가장 큰 투이선(水山)에는 동굴이 많아, 여러 세대에 걸쳐 불교 사당이 모셔져 왔어요. 후옌콩 동굴 안에서는 바위 틈으로 들어온 햇살이 불상 위로 쏟아지며 잊지 못할 분위기를 만들어요. 돌계단을 오르면 사원과 전망대가 나오고, 다낭 쪽 해안이 시원하게 내려다보여요. 산 아래 논느억 석공예 마을에서는 대대로 이어져 온 돌 조각 기술을 지금도 볼 수 있어요.",
    },
    highlights: [
      {
        title: { en: "Huyen Khong Cave", vi: "Động Huyền Không", ko: "후옌콩 동굴" },
        text: {
          en: "A vast cave lit by natural skylights, with shrines and statues carved into the rock.",
          vi: "Hang động rộng lớn được chiếu sáng bởi khe trời tự nhiên, với điện thờ và tượng tạc vào vách đá.",
          ko: "천장 틈으로 자연광이 쏟아지는 거대한 동굴로, 바위에 새긴 사당과 불상이 있어요.",
        },
      },
      {
        title: { en: "Pagodas on Thuy Son", vi: "Chùa trên núi Thủy Sơn", ko: "투이선의 사원들" },
        text: {
          en: "Visit Tam Thai and Linh Ung pagodas, tucked among trees and rocks on the mountainside.",
          vi: "Viếng chùa Tam Thai và chùa Linh Ứng nép mình giữa cây xanh và vách đá.",
          ko: "나무와 바위 사이에 자리한 땀타이 사원과 린응 사원을 둘러보세요.",
        },
      },
      {
        title: { en: "Panoramic viewpoint", vi: "Điểm ngắm toàn cảnh", ko: "파노라마 전망대" },
        text: {
          en: "Climb to the top for views over the beaches and the city skyline.",
          vi: "Leo lên đỉnh để ngắm bãi biển và đường chân trời thành phố.",
          ko: "정상에 오르면 해변과 도시 스카이라인이 한눈에 들어와요.",
        },
      },
      {
        title: { en: "Non Nuoc stone village", vi: "Làng đá Non Nước", ko: "논느억 석공예 마을" },
        text: {
          en: "Watch artisans carve statues and decorations from stone in workshops at the foot of the mountains.",
          vi: "Xem các nghệ nhân chạm khắc tượng và đồ trang trí bằng đá tại các xưởng dưới chân núi.",
          ko: "산 아래 공방에서 장인들이 돌로 불상과 장식품을 조각하는 모습을 볼 수 있어요.",
        },
      },
    ],
    photoSpots: [
      { en: "Sunbeams inside Huyen Khong Cave", vi: "Tia nắng trong động Huyền Không", ko: "후옌콩 동굴 속 햇살" },
      { en: "Mountain-top view over the coast", vi: "Toàn cảnh bờ biển từ đỉnh núi", ko: "정상에서 본 해안 풍경" },
      { en: "Pagoda gates among the rocks", vi: "Cổng chùa giữa vách đá", ko: "바위 사이 사원 문" },
    ],
    bestTime: {
      en: "Morning, when cave light is best",
      vi: "Buổi sáng, khi ánh sáng trong hang đẹp nhất",
      ko: "동굴 빛이 가장 예쁜 오전",
    },
    duration: { en: "1.5–2 hours", vi: "1,5–2 giờ", ko: "1.5~2시간" },
    distance: { km: 9, minutes: 20 },
    image: "places/marble-mountains.jpg",
    tours: ["heritage", "5-day", "custom"],
    tags: ["culture", "nature", "adventure"],
  },
  {
    slug: "son-tra",
    name: { en: "Son Tra Peninsula & Lady Buddha", vi: "Bán đảo Sơn Trà & Chùa Linh Ứng", ko: "선짜 반도 & 린응사" },
    tagline: {
      en: "A green peninsula where the Lady Buddha watches over the sea",
      vi: "Bán đảo xanh nơi tượng Phật Bà hướng ra biển cả",
      ko: "해수관음상이 바다를 내려다보는 초록빛 반도",
    },
    intro: {
      en: "Just minutes from the city, Son Tra is a forested peninsula with quiet beaches, mountain roads and the towering Lady Buddha of Linh Ung Pagoda. Perfect for a relaxed half day.",
      vi: "Chỉ cách trung tâm vài phút, Sơn Trà là bán đảo rừng xanh với bãi biển yên tĩnh, đường núi và tượng Phật Bà Quan Âm cao lớn của chùa Linh Ứng. Lý tưởng cho nửa ngày thư thả.",
      ko: "시내에서 금방 닿는 선짜 반도는 한적한 해변과 산길, 린응사의 거대한 해수관음상(레이디 붓다)이 있는 숲의 반도예요. 여유로운 반나절 코스로 딱이에요.",
    },
    story: {
      en: "Son Tra rises like a green shield on the northern edge of Da Nang, protecting the bay from the open sea. Much of the peninsula is a nature reserve, home to rare red-shanked douc langurs that you may spot in the trees if you are lucky. On its southern slope stands Linh Ung Pagoda, where a white statue of the Bodhisattva of Mercy, around 67 metres tall, faces the ocean; locals believe she protects fishermen at sea. From the pagoda terrace, the whole curve of Da Nang's coastline stretches out before you. Winding roads lead on to viewpoints and an ancient banyan tree, best enjoyed with a driver who knows the way.",
      vi: "Sơn Trà vươn lên như tấm khiên xanh ở phía bắc Đà Nẵng, che chắn vịnh khỏi biển khơi. Phần lớn bán đảo là khu bảo tồn thiên nhiên, nơi sinh sống của loài voọc chà vá chân nâu quý hiếm mà nếu may mắn bạn có thể bắt gặp trên cây. Trên sườn nam là chùa Linh Ứng, nơi tượng Phật Bà Quan Âm trắng cao khoảng 67 mét hướng ra biển; người dân tin rằng Ngài phù hộ cho ngư dân ra khơi. Từ sân chùa, toàn bộ đường cong bờ biển Đà Nẵng trải dài trước mắt. Những cung đường uốn lượn dẫn đến các điểm ngắm cảnh và cây đa cổ thụ, tuyệt nhất là đi cùng một tài xế thông thạo đường.",
      ko: "선짜 반도는 다낭 북쪽에 초록 방패처럼 솟아 바다로부터 만을 지켜 주고 있어요. 반도 대부분이 자연보호구역으로, 운이 좋으면 나무 위에서 희귀한 붉은다리두크원숭이를 만날 수도 있어요. 남쪽 비탈에는 린응사가 있고, 높이 약 67m의 하얀 해수관음상(레이디 붓다)이 바다를 바라보고 서 있어요. 현지인들은 이 관음상이 바다에 나간 어부들을 지켜 준다고 믿어요. 사원 앞마당에 서면 다낭의 해안선이 한눈에 펼쳐지고, 굽이진 산길을 따라가면 전망대와 오래된 반얀나무도 만날 수 있어요.",
    },
    highlights: [
      {
        title: { en: "Linh Ung Pagoda & Lady Buddha", vi: "Chùa Linh Ứng & tượng Phật Bà", ko: "린응사 & 해수관음상(레이디 붓다)" },
        text: {
          en: "A peaceful pagoda complex crowned by a white Lady Buddha statue around 67 metres tall, facing the sea.",
          vi: "Quần thể chùa thanh tịnh với tượng Phật Bà Quan Âm trắng cao khoảng 67 mét hướng ra biển.",
          ko: "높이 약 67m의 하얀 해수관음상이 바다를 바라보는 평화로운 사원이에요.",
        },
      },
      {
        title: { en: "Coastal viewpoints", vi: "Điểm ngắm cảnh ven biển", ko: "해안 전망 포인트" },
        text: {
          en: "Mountain roads open onto sweeping views of Da Nang Bay and the city.",
          vi: "Những con đường núi mở ra khung cảnh bao la của vịnh Đà Nẵng và thành phố.",
          ko: "산길을 따라가면 다낭만과 도시 전경이 시원하게 펼쳐져요.",
        },
      },
      {
        title: { en: "Wildlife & forest", vi: "Rừng và động vật hoang dã", ko: "숲과 야생동물" },
        text: {
          en: "Keep an eye out for the colourful red-shanked douc langurs that live in the reserve.",
          vi: "Hãy để ý tìm những chú voọc chà vá chân nâu sặc sỡ sinh sống trong khu bảo tồn.",
          ko: "보호구역에 사는 알록달록한 붉은다리두크원숭이를 찾아보세요.",
        },
      },
      {
        title: { en: "Son Tra marina & quiet beaches", vi: "Bến du thuyền & bãi biển yên tĩnh", ko: "선짜 마리나 & 한적한 해변" },
        text: {
          en: "Relax by the water with a coffee and watch boats and fishermen at work.",
          vi: "Thư giãn bên bờ nước với ly cà phê, ngắm thuyền bè và ngư dân làm việc.",
          ko: "바닷가에서 커피 한 잔과 함께 배와 어부들의 모습을 여유롭게 바라보세요.",
        },
      },
    ],
    photoSpots: [
      { en: "Lady Buddha against the blue sea", vi: "Tượng Phật Bà giữa biển xanh", ko: "푸른 바다와 해수관음상" },
      { en: "Pagoda terrace overlooking the bay", vi: "Sân chùa nhìn ra vịnh", ko: "만이 내려다보이는 사원 테라스" },
      { en: "Winding peninsula road", vi: "Cung đường uốn lượn trên bán đảo", ko: "굽이진 반도 드라이브 길" },
    ],
    bestTime: {
      en: "Early morning or late afternoon",
      vi: "Sáng sớm hoặc chiều muộn",
      ko: "이른 아침 또는 늦은 오후",
    },
    duration: { en: "Half day", vi: "Nửa ngày", ko: "반나절" },
    distance: { km: 10, minutes: 20 },
    image: "places/son-tra.jpg",
    tours: ["danang", "5-day", "custom"],
    tags: ["nature", "culture", "beach"],
  },
  {
    slug: "quang-binh",
    name: { en: "Phong Nha, Quang Binh", vi: "Phong Nha – Quảng Bình", ko: "퐁냐 (꽝빈)" },
    tagline: {
      en: "The kingdom of caves, a long scenic drive north",
      vi: "Vương quốc hang động, cách Đà Nẵng một chặng đường dài",
      ko: "다낭에서 북쪽으로 이어지는 동굴의 왕국",
    },
    intro: {
      en: "Phong Nha – Ke Bang National Park is a UNESCO World Heritage site of limestone mountains, underground rivers and some of the most beautiful caves in Asia.",
      vi: "Vườn quốc gia Phong Nha – Kẻ Bàng là Di sản Thiên nhiên Thế giới với núi đá vôi, sông ngầm và những hang động đẹp bậc nhất châu Á.",
      ko: "퐁냐-케방 국립공원은 석회암 산과 지하 강, 아시아에서 손꼽히는 아름다운 동굴이 있는 유네스코 세계자연유산이에요.",
    },
    story: {
      en: "Rivers have carved these limestone mountains for millions of years. Phong Nha Cave is entered by boat along the Son River; Paradise Cave runs for kilometres with a wooden walkway through halls of stalactites. It is a long drive from Da Nang, so it fits best into a two- or three-day private journey with a night in Phong Nha or Dong Hoi.",
      vi: "Hàng triệu năm, sông suối đã khoét sâu vào những dãy núi đá vôi nơi đây. Động Phong Nha được vào bằng thuyền trên sông Son; động Thiên Đường kéo dài hàng km với lối đi gỗ xuyên qua những khối thạch nhũ. Quãng đường từ Đà Nẵng khá xa, nên phù hợp nhất với hành trình riêng 2–3 ngày, nghỉ đêm tại Phong Nha hoặc Đồng Hới.",
      ko: "수백만 년 동안 강물이 석회암 산을 깎아 만든 곳이에요. 퐁냐 동굴은 손강을 따라 배를 타고 들어가고, 천국 동굴은 종유석 사이로 이어진 나무 산책로가 수 킬로미터 이어져요. 다낭에서 거리가 멀어 퐁냐나 동허이에서 1박하는 2~3일 프라이빗 일정이 가장 좋아요.",
    },
    highlights: [
      {
        title: { en: "Phong Nha Cave by boat", vi: "Động Phong Nha bằng thuyền", ko: "배로 들어가는 퐁냐 동굴" },
        text: {
          en: "Glide along the Son River into a cave lit by soft lights over an underground river.",
          vi: "Ngồi thuyền trên sông Son tiến vào lòng hang, ngắm sông ngầm dưới ánh đèn dịu.",
          ko: "손강을 따라 배를 타고 은은한 조명이 비추는 지하 강 동굴로 들어가요.",
        },
      },
      {
        title: { en: "Paradise Cave", vi: "Động Thiên Đường", ko: "천국 동굴" },
        text: {
          en: "Walk a long wooden boardwalk through vast halls of stalactites and stalagmites.",
          vi: "Đi bộ trên lối gỗ dài giữa những khoang hang rộng lớn đầy thạch nhũ, măng đá.",
          ko: "거대한 종유석과 석순 사이로 이어진 긴 나무 산책로를 걸어요.",
        },
      },
      {
        title: { en: "Chay River & Dark Cave", vi: "Sông Chày – Hang Tối", ko: "짜이강 & 다크 동굴" },
        text: {
          en: "For the adventurous: zipline, kayak and a swim in clear jungle water (seasonal).",
          vi: "Dành cho người thích phiêu lưu: đu dây, chèo kayak, tắm suối giữa rừng (theo mùa).",
          ko: "모험을 좋아한다면 짚라인, 카약, 맑은 계곡 수영을 즐길 수 있어요(계절 운영).",
        },
      },
    ],
    photoSpots: [
      { en: "Boats at the Phong Nha cave mouth", vi: "Thuyền ở cửa động Phong Nha", ko: "퐁냐 동굴 입구의 배" },
      { en: "Paradise Cave boardwalk", vi: "Lối gỗ trong động Thiên Đường", ko: "천국 동굴 산책로" },
      { en: "Limestone peaks along the Son River", vi: "Núi đá vôi dọc sông Son", ko: "손강을 따라 선 석회암 봉우리" },
    ],
    bestTime: { en: "March–August (dry season)", vi: "Tháng 3–8 (mùa khô)", ko: "3~8월 (건기)" },
    duration: { en: "2 days", vi: "2 ngày", ko: "2일" },
    distance: { km: 300, minutes: 330 },
    image: "",
    tours: [],
    tags: ["nature", "adventure"],
  },
];

export const getDestination = (slug: string) => destinations.find((d) => d.slug === slug);
