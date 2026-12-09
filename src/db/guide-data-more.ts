import type { SpotSeed } from "./guide-data";

/**
 * Second wave of stops for the four destination guides (added 2026-12-09), appended after the first ones.
 * Photos: the owner's AI set, files named {destination}-{NN}.png where NN is the stop's position in the guide
 * (prompts: docs/tour-image-prompts.md) — `npm run guides:images -- "<folder>"` stores them in the database.
 */
const spot = (file: string, name: SpotSeed["name"], kicker: SpotSeed["kicker"], body: SpotSeed["body"]): SpotSeed => ({ name, kicker, body, image: { file } });

export const moreSpots: Record<string, SpotSeed[]> = {
  "da-nang": [
    spot(
      "da-nang-08",
      { en: "My Khe Beach", vi: "Biển Mỹ Khê", ko: "미케 해변" },
      { en: "Sunrise on the city beach", vi: "Bình minh trên bãi biển thành phố", ko: "도심 해변의 일출" },
      {
        en: "Ten kilometres of soft white sand right in town. Come at dawn, when locals swim and fishermen pull their round basket boats onto the shore, then have breakfast at a seafood stall across the road.",
        vi: "Mười cây số cát trắng mịn ngay giữa lòng thành phố. Hãy đến lúc bình minh, khi người dân tắm biển và ngư dân kéo thuyền thúng lên bờ, rồi ăn sáng ở quán hải sản bên kia đường.",
        ko: "도심 바로 앞에 펼쳐진 10km의 부드러운 백사장이에요. 현지인이 수영하고 어부들이 바구니 배를 끌어올리는 새벽에 와서, 길 건너 해산물 가게에서 아침을 즐겨 보세요.",
      },
    ),
    spot(
      "da-nang-09",
      { en: "Son Tra Peninsula & the red-shanked douc", vi: "Bán đảo Sơn Trà & voọc chà vá chân nâu", ko: "선짜 반도와 붉은다리두크원숭이" },
      { en: "A rainforest on the city's doorstep", vi: "Khu rừng nguyên sinh sát bên thành phố", ko: "도시 바로 옆의 열대우림" },
      {
        en: "A green mountain rising out of the sea, home to the 'queen of primates' with its painted face and red legs. We drive the quiet forest road slowly and stop where the monkeys like to feed.",
        vi: "Ngọn núi xanh nhô ra biển, nơi sinh sống của loài voọc chà vá chân nâu — 'nữ hoàng linh trưởng' với khuôn mặt nhiều màu và đôi chân đỏ nâu. Chúng tôi chạy chậm trên con đường rừng yên tĩnh và dừng ở những nơi voọc hay kiếm ăn.",
        ko: "바다 위로 솟은 초록 산에 화려한 얼굴과 붉은 다리를 지닌 '영장류의 여왕'이 살아요. 조용한 숲길을 천천히 달리며 원숭이들이 즐겨 먹이를 찾는 곳에 잠시 멈춰요.",
      },
    ),
    spot(
      "da-nang-10",
      { en: "Ban Co Peak", vi: "Đỉnh Bàn Cờ", ko: "반꺼 정상" },
      { en: "The whole city at your feet", vi: "Cả thành phố dưới chân bạn", ko: "발아래 펼쳐진 도시 전경" },
      {
        en: "Legend says two fairies played chess on this rock. From almost 700 metres you see the curve of the bay, the Han River bridges and, on clear days, the Marble Mountains far to the south.",
        vi: "Truyền thuyết kể rằng hai vị tiên từng ngồi đánh cờ trên tảng đá này. Từ độ cao gần 700 mét, bạn thấy trọn vịnh biển cong, những cây cầu sông Hàn và cả Ngũ Hành Sơn xa xa phía nam vào ngày trời trong.",
        ko: "두 신선이 이 바위에서 바둑을 두었다는 전설이 있어요. 해발 약 700m에서 굽이진 만과 한강의 다리들, 맑은 날엔 멀리 남쪽의 오행산까지 한눈에 보여요.",
      },
    ),
    spot(
      "da-nang-11",
      { en: "Ghenh Bang rocks", vi: "Ghềnh Bàng", ko: "겐방 바위 해안" },
      { en: "A hidden cove of clear water", vi: "Vịnh nhỏ nước trong vắt", ko: "맑은 물빛의 숨은 만" },
      {
        en: "Granite boulders tumble into turquoise water at the foot of Son Tra. A short walk through the forest leads down to rock pools that are perfect for a swim in the calm morning sea.",
        vi: "Những khối đá granite đổ xuống làn nước xanh ngọc dưới chân Sơn Trà. Đi bộ một đoạn ngắn qua rừng là xuống tới những hồ đá, rất hợp để tắm biển khi sóng êm buổi sáng.",
        ko: "선짜 산자락의 화강암 바위들이 청록빛 바다로 흘러내려요. 숲길을 잠깐 걸어 내려가면 잔잔한 아침 바다에서 수영하기 좋은 바위 웅덩이가 나와요.",
      },
    ),
    spot(
      "da-nang-12",
      { en: "Nam O Reef", vi: "Rạn Nam Ô", ko: "남오 산호초" },
      { en: "Green moss on ancient stone", vi: "Rêu xanh phủ ghềnh đá cổ", ko: "오래된 바위를 덮은 초록 이끼" },
      {
        en: "From spring to early summer the low tide reveals a carpet of bright green moss on the reef. Pair it with a taste of Nam O's famous fish salad in the fishing village next door.",
        vi: "Từ mùa xuân đến đầu hè, khi nước ròng, cả rạn đá phủ một lớp rêu xanh mướt. Ghé làng chài bên cạnh nếm gỏi cá Nam Ô nổi tiếng là trọn chuyến đi.",
        ko: "봄부터 초여름까지 썰물이 되면 산호초 위에 선명한 초록 이끼 융단이 드러나요. 바로 옆 어촌에서 유명한 남오 생선 샐러드를 맛보면 완벽해요.",
      },
    ),
    spot(
      "da-nang-13",
      { en: "Pink Cathedral", vi: "Nhà thờ Con Gà", ko: "핑크 성당" },
      { en: "Built in 1923, crowned by a rooster", vi: "Xây năm 1923, chóp tháp có tượng gà", ko: "1923년 건립, 첨탑 위 수탉" },
      {
        en: "Da Nang's French-era cathedral is painted a cheerful pink and topped with a weathercock, which gave it its local nickname. A quick, colourful stop in the heart of the city.",
        vi: "Nhà thờ chính tòa thời Pháp của Đà Nẵng sơn màu hồng tươi, trên chóp tháp có con gà chỉ hướng gió — nên người dân gọi là Nhà thờ Con Gà. Một điểm dừng ngắn đầy màu sắc giữa trung tâm.",
        ko: "프랑스 시대에 지어진 다낭 대성당은 밝은 분홍빛에 첨탑 위 수탉 풍향계가 있어 현지에선 '닭 성당'이라 불려요. 도심 한가운데의 짧고 화사한 코스예요.",
      },
    ),
    spot(
      "da-nang-14",
      { en: "Museum of Cham Sculpture", vi: "Bảo tàng Điêu khắc Chăm", ko: "참 조각 박물관" },
      { en: "The world's finest Cham collection", vi: "Bộ sưu tập Chăm lớn nhất thế giới", ko: "세계 최대의 참파 유물 컬렉션" },
      {
        en: "Sandstone dancers, gods and mythical beasts from the Champa kingdom, gathered from temples across Central Vietnam. Visit before My Son and the ruins come alive.",
        vi: "Những vũ nữ, thần linh và linh vật bằng sa thạch của vương quốc Chăm Pa, được tập hợp từ các đền tháp khắp miền Trung. Ghé đây trước khi đến Mỹ Sơn, phế tích sẽ trở nên sống động hơn nhiều.",
        ko: "중부 베트남 곳곳의 사원에서 모은 참파 왕국의 사암 무희, 신, 신화 속 동물들이에요. 미선에 가기 전에 들르면 유적이 훨씬 생생하게 다가와요.",
      },
    ),
    spot(
      "da-nang-15",
      { en: "The Han River swing bridge at night", vi: "Cầu quay sông Hàn về đêm", ko: "밤의 한강 회전교" },
      { en: "Lights that dance on the water", vi: "Ánh đèn nhảy múa trên mặt sông", ko: "물 위에서 춤추는 불빛" },
      {
        en: "The city's beloved bridge changes colour after dark, and late at night it swings open to let ships pass. A river cruise shows every lit bridge, from the Dragon to Tran Thi Ly.",
        vi: "Cây cầu gắn bó với người Đà Nẵng đổi màu khi đêm xuống, và khuya lại quay mình cho tàu thuyền qua. Một chuyến du thuyền trên sông cho bạn ngắm trọn các cây cầu lung linh, từ cầu Rồng đến cầu Trần Thị Lý.",
        ko: "다낭 사람들이 사랑하는 이 다리는 해가 지면 색이 바뀌고, 늦은 밤엔 배가 지나가도록 회전해 열려요. 리버 크루즈를 타면 용다리부터 쩐티리 다리까지 불 밝힌 다리를 모두 볼 수 있어요.",
      },
    ),
    spot(
      "da-nang-16",
      { en: "Sun Wheel & Asia Park", vi: "Vòng quay Sun Wheel & Asia Park", ko: "선 휠과 아시아 파크" },
      { en: "An evening ride above the river", vi: "Ngắm sông từ trên cao lúc chiều tối", ko: "강 위로 오르는 저녁 관람차" },
      {
        en: "One of Asia's tallest Ferris wheels lights up the Han riverbank every evening. Ride it at sunset for a slow, glowing view over the city — a favourite with families.",
        vi: "Một trong những vòng quay cao nhất châu Á bừng sáng bên bờ sông Hàn mỗi tối. Lên vòng quay lúc hoàng hôn để ngắm thành phố chầm chậm lên đèn — nơi các gia đình rất thích.",
        ko: "아시아에서 손꼽히게 높은 관람차가 매일 저녁 한강변을 밝혀요. 해 질 녘에 타면 불이 하나둘 켜지는 도시를 천천히 내려다볼 수 있어 가족 여행객에게 인기예요.",
      },
    ),
  ],
  "hoi-an": [
    spot(
      "hoi-an-08",
      { en: "Fujian Assembly Hall", vi: "Hội quán Phúc Kiến", ko: "푸젠 회관" },
      { en: "Dragons, incense and red lacquer", vi: "Rồng chầu, khói hương và sơn son", ko: "용 장식과 향, 붉은 옻칠" },
      {
        en: "Built by Chinese merchants in the 17th century to honour Thien Hau, goddess of the sea. Look up at the giant spiral incense coils, each one burning for weeks for a family's wish.",
        vi: "Do thương nhân người Hoa xây vào thế kỷ 17 để thờ Thiên Hậu, nữ thần biển cả. Ngước nhìn những vòng nhang xoắn khổng lồ — mỗi vòng cháy hàng tuần liền cho một điều ước của một gia đình.",
        ko: "17세기 중국 상인들이 바다의 여신 티엔허우를 모시려고 지은 곳이에요. 천장에 매달린 거대한 나선형 향을 올려다보세요. 하나하나가 몇 주 동안 타며 한 가족의 소원을 빌어요.",
      },
    ),
    spot(
      "hoi-an-09",
      { en: "Tan Ky Old House", vi: "Nhà cổ Tấn Ký", ko: "떤끼 고가" },
      { en: "Seven generations under one roof", vi: "Bảy thế hệ chung một mái nhà", ko: "한 지붕 아래 7대" },
      {
        en: "A merchant's house over 200 years old, blending Vietnamese, Chinese and Japanese carpentry. The family still lives here and shows you the flood marks left on the walls by the river.",
        vi: "Ngôi nhà thương nhân hơn 200 năm tuổi, kết hợp kiến trúc gỗ Việt, Hoa và Nhật. Gia đình vẫn sống ở đây và sẽ chỉ cho bạn những vạch nước lũ sông Hoài in trên tường.",
        ko: "200년이 넘은 상인의 집으로 베트남·중국·일본식 목조 건축이 어우러져 있어요. 지금도 가족이 살고 있으며, 벽에 남은 강물 홍수 자국을 직접 보여 줘요.",
      },
    ),
    spot(
      "hoi-an-10",
      { en: "Yellow walls & ao dai", vi: "Bức tường vàng & áo dài", ko: "노란 벽과 아오자이" },
      { en: "The most photographed street in town", vi: "Góc phố được chụp nhiều nhất", ko: "가장 많이 찍히는 골목" },
      {
        en: "Mustard-yellow walls draped with bougainvillea — Hoi An's signature backdrop. Rent an ao dai for an hour and stroll the quiet lanes in the soft morning light.",
        vi: "Những bức tường vàng nghệ phủ hoa giấy — phông nền đặc trưng của Hội An. Thuê một bộ áo dài trong một giờ và dạo các con hẻm yên tĩnh dưới nắng sớm dịu nhẹ.",
        ko: "부겐빌레아가 늘어진 겨자색 벽은 호이안의 상징적인 배경이에요. 아오자이를 한 시간 빌려 부드러운 아침 햇살 속 조용한 골목을 걸어 보세요.",
      },
    ),
    spot(
      "hoi-an-11",
      { en: "Thanh Ha Pottery Village", vi: "Làng gốm Thanh Hà", ko: "탄하 도자기 마을" },
      { en: "Five centuries of river clay", vi: "Năm thế kỷ đất sét bên sông", ko: "500년 이어진 강가의 흙" },
      {
        en: "Red-brown pots dry in the sun along the Thu Bon River. The potters will sit you at the wheel and help you shape your own little piece to take home.",
        vi: "Những chiếc lu gốm nâu đỏ phơi nắng dọc sông Thu Bồn. Các nghệ nhân sẽ cho bạn ngồi bàn xoay và giúp bạn nặn một món đồ nhỏ của riêng mình để mang về.",
        ko: "투본강을 따라 적갈색 항아리들이 햇볕에 말라 가요. 도공들이 물레 앞에 앉혀 주고, 직접 작은 작품을 빚어 가져갈 수 있게 도와줘요.",
      },
    ),
    spot(
      "hoi-an-12",
      { en: "Tra Que Vegetable Village", vi: "Làng rau Trà Quế", ko: "짜꿰 채소 마을" },
      { en: "Farm, cook, eat", vi: "Làm vườn, nấu ăn, thưởng thức", ko: "기르고, 요리하고, 맛보기" },
      {
        en: "Fragrant herbs grown with seaweed from the lagoon, watered by hand from two cans on a shoulder pole. Try a little farming, then cook a family-style lunch with what you picked.",
        vi: "Rau thơm được bón bằng rong rêu từ đầm, tưới bằng đôi thùng gánh trên vai. Thử làm nông một chút rồi nấu bữa trưa kiểu gia đình với chính rau bạn vừa hái.",
        ko: "석호에서 건진 해초로 거름을 주고, 어깨에 멘 물통 두 개로 손수 물을 주며 키운 향긋한 허브예요. 잠시 농사를 체험한 뒤 직접 딴 채소로 가정식 점심을 만들어요.",
      },
    ),
    spot(
      "hoi-an-13",
      { en: "Kim Bong Carpentry Village", vi: "Làng mộc Kim Bồng", ko: "낌봉 목공 마을" },
      { en: "The hands that built the old town", vi: "Những đôi tay dựng nên phố cổ", ko: "올드타운을 지은 손길" },
      {
        en: "Across the river by small ferry, carpenters still carve the doors, beams and boats that keep Hoi An standing. Watch a master at work in the cool shade of a workshop.",
        vi: "Qua sông bằng đò nhỏ, những người thợ mộc vẫn chạm khắc cửa, xà và đóng thuyền giữ cho Hội An đứng vững. Ngắm nghệ nhân làm việc trong bóng mát của xưởng gỗ.",
        ko: "작은 배로 강을 건너면 호이안을 지탱하는 문과 들보, 배를 지금도 깎아 내는 목수들이 있어요. 시원한 공방 그늘에서 장인의 손길을 지켜보세요.",
      },
    ),
    spot(
      "hoi-an-14",
      { en: "An Bang Beach", vi: "Biển An Bàng", ko: "안방 해변" },
      { en: "Ten minutes from the lanterns", vi: "Cách phố đèn lồng mười phút", ko: "등불 거리에서 10분" },
      {
        en: "A relaxed stretch of sand with thatched umbrellas and beach cafés. Perfect for a lazy afternoon swim before heading back to the old town for the evening lights.",
        vi: "Bãi cát thư thả với dù lá và những quán cà phê ven biển. Lý tưởng cho một buổi chiều tắm biển thong thả trước khi quay lại phố cổ ngắm đèn lên.",
        ko: "초가 파라솔과 해변 카페가 늘어선 여유로운 백사장이에요. 저녁 등불을 보러 올드타운에 돌아가기 전, 느긋하게 오후 수영을 즐기기 좋아요.",
      },
    ),
    spot(
      "hoi-an-15",
      { en: "Cu Lao Cham Islands", vi: "Cù Lao Chàm", ko: "꾸라오짬 섬" },
      { en: "A UNESCO biosphere reserve", vi: "Khu dự trữ sinh quyển thế giới", ko: "유네스코 생물권 보전지역" },
      {
        en: "A speedboat ride from Cua Dai brings you to quiet islands with clear water and living coral. Snorkel the reef, then lunch on fresh seafood in the fishing village.",
        vi: "Đi cano từ Cửa Đại là tới cụm đảo yên bình với làn nước trong và san hô sống. Lặn ngắm san hô rồi ăn trưa hải sản tươi ở làng chài trên đảo.",
        ko: "끄어다이에서 스피드보트를 타면 맑은 물과 살아 있는 산호가 있는 조용한 섬에 닿아요. 스노클링 후 어촌에서 싱싱한 해산물 점심을 즐겨요.",
      },
    ),
    spot(
      "hoi-an-16",
      { en: "My Son Sanctuary", vi: "Thánh địa Mỹ Sơn", ko: "미선 유적지" },
      { en: "A UNESCO World Heritage site", vi: "Di sản Văn hóa Thế giới", ko: "유네스코 세계문화유산" },
      {
        en: "Brick towers of the Champa kings stand in a jungle valley under Cat's Tooth Mountain, built between the 4th and 13th centuries. Arrive early, when the mist still hangs over the temples.",
        vi: "Những tháp gạch của các vua Chăm Pa nằm trong thung lũng rừng dưới chân núi Răng Mèo, được xây từ thế kỷ 4 đến 13. Đến sớm khi sương còn giăng trên các đền tháp.",
        ko: "4세기부터 13세기에 걸쳐 지어진 참파 왕들의 벽돌 탑이 고양이 이빨 산 아래 정글 계곡에 서 있어요. 사원 위로 안개가 걸린 이른 시간에 도착해 보세요.",
      },
    ),
  ],
  hue: [
    spot(
      "hue-06",
      { en: "Tomb of Emperor Tu Duc", vi: "Lăng Tự Đức", ko: "뜨득 황릉" },
      { en: "A poet-king's garden retreat", vi: "Khu vườn của vị vua thi sĩ", ko: "시인 황제의 정원 별궁" },
      {
        en: "Lotus lakes, pine hills and wooden pavilions where the emperor wrote poetry long before he was buried here. The most romantic of Hue's royal tombs.",
        vi: "Hồ sen, đồi thông và những thủy tạ gỗ nơi nhà vua làm thơ từ lâu trước khi yên nghỉ tại đây. Lăng tẩm thơ mộng nhất của cố đô.",
        ko: "황제가 이곳에 묻히기 훨씬 전부터 시를 쓰던 연못과 소나무 언덕, 목조 정자가 있어요. 후에 황릉 가운데 가장 낭만적인 곳이에요.",
      },
    ),
    spot(
      "hue-07",
      { en: "Tomb of Emperor Minh Mang", vi: "Lăng Minh Mạng", ko: "민망 황릉" },
      { en: "Perfect symmetry by the river", vi: "Đối xứng hoàn hảo bên dòng sông", ko: "강가의 완벽한 대칭" },
      {
        en: "A long axis of gates, courtyards and bridges mirrored in calm lakes, all laid out with strict harmony. Quiet and majestic, it shows the Nguyen dynasty at its height.",
        vi: "Trục thần đạo dài với cổng, sân và cầu soi bóng trên mặt hồ tĩnh lặng, sắp đặt hài hòa nghiêm cẩn. Trầm mặc và uy nghi, thể hiện thời kỳ hưng thịnh của nhà Nguyễn.",
        ko: "문과 마당, 다리가 하나의 긴 축을 따라 고요한 호수에 비치도록 엄격한 조화로 배치되어 있어요. 고요하고 장엄하여 응우옌 왕조의 전성기를 보여 줘요.",
      },
    ),
    spot(
      "hue-08",
      { en: "Truong Tien Bridge", vi: "Cầu Trường Tiền", ko: "쯔엉띠엔 다리" },
      { en: "Six spans across the Perfume River", vi: "Sáu vài mười hai nhịp", ko: "흐엉강을 가로지르는 여섯 경간" },
      {
        en: "The steel bridge of the old songs, built in the 1890s, glows in changing colours at night. Walk across at dusk as the boats light their lanterns below.",
        vi: "Cây cầu thép đi vào bao câu hò, được xây từ những năm 1890, đổi màu lung linh khi đêm về. Đi bộ qua cầu lúc chạng vạng khi thuyền bên dưới thắp đèn.",
        ko: "옛 노래에 등장하는 1890년대의 철교로, 밤이면 색이 바뀌며 빛나요. 해 질 무렵 다리를 건너며 아래 배들이 등불을 밝히는 모습을 보세요.",
      },
    ),
    spot(
      "hue-09",
      { en: "Perfume River & royal folk songs", vi: "Sông Hương & ca Huế trên thuyền rồng", ko: "흐엉강과 궁중 민요 뱃놀이" },
      { en: "An evening on a dragon boat", vi: "Một tối trên thuyền rồng", ko: "용선 위에서 보내는 저녁" },
      {
        en: "Musicians in ao dai sing the gentle ca Hue of the old court while the boat drifts on the river. At the end, float a paper lantern for luck.",
        vi: "Các nghệ sĩ trong tà áo dài cất lên những làn điệu ca Huế cung đình khi thuyền trôi chầm chậm trên sông. Cuối buổi, thả một chiếc đèn hoa đăng cầu may.",
        ko: "배가 강 위를 천천히 흐르는 동안 아오자이를 입은 음악가들이 옛 궁중의 부드러운 까후에를 불러요. 마지막엔 행운을 비는 종이 등불을 띄워요.",
      },
    ),
    spot(
      "hue-10",
      { en: "Dong Ba Market", vi: "Chợ Đông Ba", ko: "동바 시장" },
      { en: "Hue's oldest market", vi: "Ngôi chợ lâu đời nhất xứ Huế", ko: "후에에서 가장 오래된 시장" },
      {
        en: "Conical hats, sesame candy and mounds of fresh fruit under the clock tower. Taste a bowl of bun bo Hue or banh beo among the locals.",
        vi: "Nón lá, kẹo mè xửng và những sạp trái cây tươi dưới tháp đồng hồ. Thưởng thức tô bún bò Huế hay đĩa bánh bèo giữa người dân địa phương.",
        ko: "시계탑 아래 원뿔 모자와 깨엿, 신선한 과일이 수북해요. 현지인 사이에 앉아 분보후에나 반배오를 맛보세요.",
      },
    ),
    spot(
      "hue-11",
      { en: "Thanh Toan tile-roofed bridge", vi: "Cầu ngói Thanh Toàn", ko: "탄또안 기와 다리" },
      { en: "Built in 1776 among rice fields", vi: "Xây năm 1776 giữa đồng lúa", ko: "1776년 논 사이에 지어진 다리" },
      {
        en: "A wooden bridge with a tiled roof, gifted to the village by a kind-hearted lady. Rest on its benches like farmers have for centuries, then cycle the rice paddies.",
        vi: "Cây cầu gỗ mái ngói do một người phụ nữ hảo tâm hiến tặng cho làng. Ngồi nghỉ trên băng ghế như bao thế hệ nông dân, rồi đạp xe giữa đồng lúa.",
        ko: "마음씨 고운 한 여인이 마을에 기증한 기와지붕 목조 다리예요. 수백 년간 농부들이 그랬듯 벤치에서 쉬다가 논길을 자전거로 달려 보세요.",
      },
    ),
    spot(
      "hue-12",
      { en: "Tam Giang Lagoon", vi: "Phá Tam Giang", ko: "땀장 석호" },
      { en: "Southeast Asia's largest lagoon", vi: "Đầm phá lớn nhất Đông Nam Á", ko: "동남아시아 최대의 석호" },
      {
        en: "Fishing nets on bamboo poles stand silhouetted against the sunset. Take a small boat out with a fisherman and eat what the lagoon gives that day.",
        vi: "Những vó lưới trên cọc tre in bóng trên nền hoàng hôn. Lên thuyền nhỏ cùng ngư dân và thưởng thức sản vật phá Tam Giang ngay trong ngày.",
        ko: "대나무 장대에 걸린 그물이 노을 속에 실루엣을 그려요. 어부와 작은 배를 타고 나가 그날 석호에서 잡은 것을 맛보세요.",
      },
    ),
    spot(
      "hue-13",
      { en: "Hien Lam Pavilion & the Nine Dynastic Urns", vi: "Hiển Lâm Các & Cửu Đỉnh", ko: "히엔럼각과 구정" },
      { en: "A UNESCO documentary heritage", vi: "Di sản tư liệu thế giới", ko: "유네스코 세계기록유산" },
      {
        en: "Inside the Imperial City stand nine bronze urns cast in the 1830s, decorated with the rivers, mountains, animals and plants of the whole country.",
        vi: "Trong Hoàng thành là chín chiếc đỉnh đồng đúc vào những năm 1830, chạm khắc sông núi, muông thú và cây cỏ của cả đất nước.",
        ko: "황성 안에는 1830년대에 주조된 아홉 개의 청동 솥이 서 있으며, 나라 전체의 강과 산, 동물과 식물이 새겨져 있어요.",
      },
    ),
    spot(
      "hue-14",
      { en: "Vong Canh Hill", vi: "Đồi Vọng Cảnh", ko: "봉까인 언덕" },
      { en: "Sunset over the Perfume River", vi: "Hoàng hôn trên sông Hương", ko: "흐엉강 위의 노을" },
      {
        en: "A pine-covered hill where the river bends between green mountains. Bring a drink at golden hour and watch the mist roll in over the water.",
        vi: "Ngọn đồi thông nơi dòng sông uốn mình giữa núi xanh. Mang theo đồ uống vào giờ vàng và ngắm sương lan trên mặt nước.",
        ko: "초록 산 사이로 강이 굽이도는 소나무 언덕이에요. 골든 아워에 음료를 들고 와 물 위로 안개가 피어오르는 모습을 감상하세요.",
      },
    ),
  ],
  "quang-binh": [
    spot(
      "quang-binh-06",
      { en: "Chay River – Dark Cave", vi: "Sông Chày – Hang Tối", ko: "짜이강 – 다크 동굴" },
      { en: "Zipline, kayak and mud bath", vi: "Đu dây, chèo kayak và tắm bùn", ko: "짚라인, 카약, 머드 목욕" },
      {
        en: "Fly over the emerald river on a zipline, swim into a pitch-dark cave and float in its natural mud bath. Rinse off with a kayak race back across the water.",
        vi: "Đu dây bay qua dòng sông xanh ngọc, bơi vào hang tối om và nổi lềnh bềnh trong hồ bùn tự nhiên. Rửa sạch bằng một cuộc đua kayak trên sông.",
        ko: "짚라인을 타고 에메랄드빛 강 위를 날아 칠흑 같은 동굴로 헤엄쳐 들어가, 천연 머드 웅덩이에 둥둥 떠 보세요. 돌아올 땐 카약 경주로 씻어 내요.",
      },
    ),
    spot(
      "quang-binh-07",
      { en: "Mooc Spring", vi: "Suối nước Moọc", ko: "목 온천 계곡" },
      { en: "Cool blue water in the jungle", vi: "Dòng nước xanh mát giữa rừng", ko: "정글 속 시원한 푸른 물" },
      {
        en: "Crystal water bubbles up from under the limestone and runs through the forest. Cross the bamboo bridges, swim in the natural pools and picnic in the shade.",
        vi: "Dòng nước trong vắt trào lên từ lòng núi đá vôi và chảy qua cánh rừng. Đi trên những cây cầu tre, tắm trong hồ tự nhiên và picnic dưới bóng cây.",
        ko: "석회암 아래에서 수정 같은 물이 솟아 숲을 흘러요. 대나무 다리를 건너고 천연 웅덩이에서 수영한 뒤 그늘에서 피크닉을 즐겨요.",
      },
    ),
    spot(
      "quang-binh-08",
      { en: "Son Doong Cave", vi: "Hang Sơn Đoòng", ko: "선둥 동굴" },
      { en: "The largest cave on Earth", vi: "Hang động lớn nhất thế giới", ko: "지구에서 가장 큰 동굴" },
      {
        en: "A cave so vast it holds its own jungle and clouds, discovered by a local man in 1990. Visits are rare multi-day expeditions booked far ahead — we can drive you to the start.",
        vi: "Hang động rộng đến mức có cả rừng và mây riêng bên trong, được một người dân địa phương phát hiện năm 1990. Chỉ có các chuyến thám hiểm nhiều ngày, đặt trước rất lâu — chúng tôi có thể đưa bạn đến điểm xuất phát.",
        ko: "내부에 자체 정글과 구름이 있을 만큼 거대한 동굴로, 1990년 현지 주민이 발견했어요. 몇 달 전 예약해야 하는 다일 탐험으로만 갈 수 있으며, 저희가 출발 지점까지 모셔다 드려요.",
      },
    ),
    spot(
      "quang-binh-09",
      { en: "Hang En", vi: "Hang Én", ko: "항엔(제비 동굴)" },
      { en: "Camp beside an underground lake", vi: "Cắm trại bên hồ ngầm", ko: "지하 호수 옆 캠핑" },
      {
        en: "The world's third-largest cave, home to thousands of swiftlets. Trek through the jungle and villages, then sleep on a sandy beach inside the cave as light pours through the entrance.",
        vi: "Hang động lớn thứ ba thế giới, nơi hàng nghìn chim én làm tổ. Đi bộ xuyên rừng và bản làng, rồi ngủ trên bãi cát trong lòng hang khi ánh sáng tràn qua cửa động.",
        ko: "세계에서 세 번째로 큰 동굴로 수천 마리의 칼새가 살아요. 정글과 마을을 지나 트레킹한 뒤, 입구로 빛이 쏟아지는 동굴 안 모래사장에서 하룻밤을 보내요.",
      },
    ),
    spot(
      "quang-binh-10",
      { en: "Quang Phu sand dunes", vi: "Đồi cát Quang Phú", ko: "꽝푸 모래 언덕" },
      { en: "Golden dunes by the sea", vi: "Đồi cát vàng bên biển", ko: "바다 옆 황금빛 사구" },
      {
        en: "Rolling dunes just outside Dong Hoi glow gold in the late afternoon. Slide down on a sandboard, then watch the sun set over the sea.",
        vi: "Những đồi cát nhấp nhô ngay ngoài Đồng Hới ánh vàng lúc chiều muộn. Trượt cát xuống dốc rồi ngắm mặt trời lặn trên biển.",
        ko: "동허이 바로 근처의 굽이치는 모래 언덕이 늦은 오후 황금빛으로 물들어요. 샌드보드를 타고 내려온 뒤 바다 위로 지는 해를 바라보세요.",
      },
    ),
    spot(
      "quang-binh-11",
      { en: "Da Nhay Beach", vi: "Biển Đá Nhảy", ko: "다냐이 해변" },
      { en: "Where the mountain meets the sea", vi: "Nơi núi gặp biển", ko: "산과 바다가 만나는 곳" },
      {
        en: "Layered rocks step down into the waves at the foot of the Hoanh Son range. A wild, beautiful stop on the coast road between Phong Nha and the north.",
        vi: "Những phiến đá xếp tầng bước xuống sóng dưới chân dãy Hoành Sơn. Điểm dừng hoang sơ và đẹp trên cung đường biển giữa Phong Nha và phía bắc.",
        ko: "호앙선 산맥 자락에서 층층이 쌓인 바위가 파도 속으로 이어져요. 퐁냐와 북쪽을 잇는 해안 도로 위의 거칠고 아름다운 정류지예요.",
      },
    ),
    spot(
      "quang-binh-12",
      { en: "Vung Chua – Yen Island", vi: "Vũng Chùa – Đảo Yến", ko: "붕추아 – 옌 섬" },
      { en: "A peaceful bay of pine and sea", vi: "Vịnh biển yên bình giữa rừng thông", ko: "소나무와 바다의 고요한 만" },
      {
        en: "A sacred, quiet place on the coast facing a small swiftlet island, surrounded by pine forest and clear blue water. Visitors come to pay their respects and enjoy the calm.",
        vi: "Vùng đất linh thiêng, tĩnh lặng bên bờ biển nhìn ra đảo Yến nhỏ, bao quanh là rừng thông và nước biển xanh trong. Du khách đến viếng thăm và tận hưởng sự bình yên.",
        ko: "작은 제비 섬을 마주한 해안의 신성하고 조용한 곳으로, 소나무 숲과 맑고 푸른 바다로 둘러싸여 있어요. 방문객들이 참배하며 평온함을 누리러 와요.",
      },
    ),
    spot(
      "quang-binh-13",
      { en: "Quang Binh Gate & the Nhat Le River", vi: "Quảng Bình Quan & sông Nhật Lệ", ko: "꽝빈 관문과 녓레강" },
      { en: "Dong Hoi's old citadel gate", vi: "Cổng thành cổ Đồng Hới", ko: "동허이의 옛 성문" },
      {
        en: "A restored 17th-century gate stands by the riverside promenade of Dong Hoi. Stroll the bank at sunset as fishing boats return and the cafés fill up.",
        vi: "Cổng thành thế kỷ 17 được trùng tu đứng bên bờ sông Đồng Hới. Dạo bờ sông lúc hoàng hôn khi thuyền đánh cá trở về và quán cà phê dần đông.",
        ko: "복원된 17세기 성문이 동허이 강변 산책로 옆에 서 있어요. 고깃배가 돌아오고 카페가 하나둘 차는 해 질 녘에 강둑을 걸어 보세요.",
      },
    ),
  ],
};
