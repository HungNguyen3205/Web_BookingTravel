/**
 * Default content of the four destination guides (home showcase + /destinations/{id}).
 * Text only — photos are NOT in the repository: `image` says where to fetch each one once,
 * then scripts/import-guide-images.ts stores it in the `media` table.
 *   file: the end of a file name in the photo folder given to the script (the owner's photo set)
 *   url:  a public link (Wikimedia Commons, Google Drive…), with the credit its licence requires
 * The admin can change every text and photo later (Admin → Điểm đến).
 */
import { moreSpots } from "./guide-data-more";

type L = { en: string; vi: string; ko: string };
export type ImageSource = { file?: string; url?: string; credit?: string };
export type SpotSeed = { name: L; kicker: L; body: L; image: ImageSource };
export type GuideSeed = {
  id: string;
  name: L;
  tagline: L;
  intro: L;
  distance: L;
  /** the artistic poster; hasTitle = the place name is painted into it */
  art?: ImageSource & { hasTitle: boolean };
  spots: SpotSeed[];
};

const commons = (thumb: string, artist: string, license: string) => ({ url: thumb, credit: `${artist} · ${license} · Wikimedia Commons` });

export const guideSeeds: GuideSeed[] = [
  {
    id: "da-nang",
    name: { en: "Da Nang", vi: "Đà Nẵng", ko: "다낭" },
    tagline: {
      en: "Golden hands in the clouds, a dragon over the river",
      vi: "Đôi bàn tay vàng giữa mây, rồng lửa trên sông Hàn",
      ko: "구름 위 황금 손, 강 위를 나는 용",
    },
    intro: {
      en: "Our home city has it all within an hour's drive: the Golden Bridge above the clouds, a 67-metre Lady Buddha watching the sea, marble caves full of shrines, and a riverfront that glows every night. Here is the route we love to drive with our guests.",
      vi: "Thành phố quê hương của chúng tôi có đủ mọi thứ trong vòng một giờ lái xe: Cầu Vàng trên mây, tượng Quan Âm cao 67 mét hướng ra biển, những hang động Ngũ Hành Sơn đầy đền thờ và bờ sông Hàn rực sáng mỗi đêm. Đây là hành trình chúng tôi yêu thích nhất khi đưa khách đi.",
      ko: "우리의 고향 다낭에는 차로 한 시간 안에 모든 것이 있어요. 구름 위의 골든브릿지, 바다를 바라보는 67m 해수관음상, 사당이 숨은 오행산 동굴, 매일 밤 빛나는 한강변까지. 저희가 손님과 가장 즐겨 달리는 코스를 소개해요.",
    },
    distance: { en: "Our home base · 10 min from the airport", vi: "Nơi chúng tôi xuất phát · 10 phút từ sân bay", ko: "저희의 출발지 · 공항에서 10분" },
    art: { file: "da-nang-art", hasTitle: true },
    spots: [
      {
        name: { en: "Golden Bridge, Ba Na Hills", vi: "Cầu Vàng – Bà Nà Hills", ko: "바나힐 골든브릿지" },
        kicker: { en: "About 1,400 m above the sea", vi: "Ở độ cao khoảng 1.400 m", ko: "해발 약 1,400m" },
        body: {
          en: "A ribbon of gold held up by two giant moss-covered stone hands, floating among the clouds of the Truong Son range. Ride one of the world's longest cable cars up, arrive early before the crowds, and the mist often parts just for your photo.",
          vi: "Dải lụa vàng được nâng đỡ bởi đôi bàn tay đá khổng lồ phủ rêu, lơ lửng giữa mây núi Trường Sơn. Lên bằng một trong những tuyến cáp treo dài nhất thế giới, đến sớm trước giờ đông khách — sương mù thường tan ra đúng lúc bạn bấm máy.",
          ko: "이끼 낀 거대한 돌 손이 떠받친 황금빛 다리가 쯔엉선 산맥의 구름 사이에 떠 있어요. 세계에서 손꼽히게 긴 케이블카를 타고 올라가, 붐비기 전 이른 시간에 도착하면 안개가 사진 찍는 순간 걷히곤 해요.",
        },
        image: { file: "a523fb2b5b48b80756828132eb0f5668" },
      },
      {
        name: { en: "French Village on the summit", vi: "Làng Pháp trên đỉnh Bà Nà", ko: "바나 정상의 프렌치 빌리지" },
        kicker: { en: "A hill station since 1919", vi: "Khu nghỉ dưỡng từ năm 1919", ko: "1919년부터 이어진 고원 휴양지" },
        body: {
          en: "The French built a cool mountain retreat here a century ago. Today a storybook village of spires, cobbled squares and flower gardens sits on the peak, wrapped in fresh air that feels like spring all year.",
          vi: "Người Pháp đã dựng khu nghỉ mát trên núi này từ hơn một thế kỷ trước. Ngày nay, ngôi làng cổ tích với tháp nhọn, quảng trường lát đá và vườn hoa nằm trên đỉnh núi, khí hậu mát lành như mùa xuân quanh năm.",
          ko: "백 년 전 프랑스인들이 이곳에 시원한 산중 휴양지를 세웠어요. 지금은 뾰족한 첨탑과 돌길 광장, 꽃 정원이 어우러진 동화 같은 마을이 정상에 자리하고, 일 년 내내 봄 같은 공기가 감싸요.",
        },
        image: { file: "608d50b79f13adc7208b9a9f49647b3a" },
      },
      {
        name: { en: "Lady Buddha, Linh Ung Pagoda", vi: "Tượng Quan Âm – Chùa Linh Ứng Sơn Trà", ko: "선짜 영응사 해수관음상" },
        kicker: { en: "67 m tall, facing the sea", vi: "Cao 67 m, hướng ra biển", ko: "높이 67m, 바다를 향해" },
        body: {
          en: "On the slopes of Son Tra Peninsula, the white statue of the Goddess of Mercy looks out over the bay, said to protect the fishermen at sea. Come at sunrise for golden light on the coast and a quiet pagoda garden.",
          vi: "Trên sườn bán đảo Sơn Trà, tượng Phật Bà Quan Âm trắng muốt hướng ra vịnh biển, như che chở cho ngư dân ra khơi. Đến lúc bình minh để ngắm nắng vàng trải trên bờ biển và khu vườn chùa tĩnh lặng.",
          ko: "선짜 반도 산자락에서 하얀 관음상이 만을 내려다보며 바다로 나가는 어부들을 지켜 준다고 해요. 해 뜰 무렵에 오면 해안을 물들이는 황금빛과 고요한 사찰 정원을 만날 수 있어요.",
        },
        image: { file: "0fba2da0c2dc32ac448fa5434c4427a5" },
      },
      {
        name: { en: "Marble Mountains", vi: "Ngũ Hành Sơn", ko: "오행산(마블 마운틴)" },
        kicker: { en: "Five peaks, five elements", vi: "Năm ngọn núi, năm hành", ko: "다섯 봉우리, 다섯 원소" },
        body: {
          en: "Five marble and limestone hills named after metal, wood, water, fire and earth. Climb the stone stairs into candle-lit caves where Buddhas are carved into the rock and sunlight falls through openings in the roof.",
          vi: "Năm ngọn núi đá vôi, cẩm thạch mang tên Kim, Mộc, Thủy, Hỏa, Thổ. Leo những bậc đá vào các hang động lung linh ánh nến, nơi tượng Phật tạc vào vách đá và ánh nắng rọi xuống qua khe trần hang.",
          ko: "금·목·수·화·토의 이름을 딴 다섯 개의 대리석 언덕이에요. 돌계단을 올라 촛불이 일렁이는 동굴에 들어서면 바위에 새긴 불상과 천장 틈으로 쏟아지는 햇살이 기다려요.",
        },
        image: { file: "01e059d270838e3616bf1b83400580a4" },
      },
      {
        name: { en: "Dragon Bridge & the Han River", vi: "Cầu Rồng & sông Hàn", ko: "용다리와 한강" },
        kicker: { en: "Fire & water · weekend nights", vi: "Phun lửa, phun nước · tối cuối tuần", ko: "불과 물 쇼 · 주말 밤" },
        body: {
          en: "A golden dragon arches across the river and, on weekend nights at 9 pm, breathes fire and water over the crowd. The riverbank parks around it fill with lights, music and families — the best place to feel the city's evening rhythm.",
          vi: "Con rồng vàng uốn mình vắt qua sông Hàn, và vào 21 giờ tối cuối tuần sẽ phun lửa, phun nước trước đám đông. Những công viên ven sông quanh cầu rực rỡ ánh đèn, âm nhạc và các gia đình — nơi cảm nhận rõ nhất nhịp sống về đêm của thành phố.",
          ko: "황금빛 용이 강을 가로지르고, 주말 밤 9시에는 관객 앞에서 불과 물을 뿜어요. 다리 주변 강변 공원은 불빛과 음악, 가족들로 가득해 도시의 밤 분위기를 느끼기에 가장 좋은 곳이에요.",
        },
        image: { file: "e78c0d4eaf154b2de8e6fac141bcbd65" },
      },
      {
        name: { en: "Love Lock Bridge", vi: "Cầu Tình Yêu", ko: "사랑의 다리" },
        kicker: { en: "Red heart lanterns by the river", vi: "Đèn lồng trái tim đỏ bên sông", ko: "강가의 빨간 하트 등불" },
        body: {
          en: "A short walk from the Dragon Bridge, couples lock their padlocks onto the railings under rows of heart-shaped lanterns. At night the pier glows red against the colourful bridges — a sweet stop after dinner.",
          vi: "Cách Cầu Rồng vài bước chân, các cặp đôi khóa ổ khóa tình yêu lên lan can dưới hàng đèn lồng hình trái tim. Về đêm, cây cầu bừng sắc đỏ giữa những cây cầu rực rỡ sắc màu — điểm dừng ngọt ngào sau bữa tối.",
          ko: "용다리에서 조금만 걸으면, 하트 모양 등불 아래 연인들이 난간에 자물쇠를 걸어요. 밤이면 형형색색 다리들 사이로 붉게 빛나 저녁 식사 후 들르기 좋은 낭만적인 곳이에요.",
        },
        image: { file: "926a2861b842b915bd76c2e49b700d35" },
      },
      {
        name: { en: "Hai Van Pass", vi: "Đèo Hải Vân", ko: "하이번 고개" },
        kicker: { en: "Where the clouds meet the sea", vi: "Nơi mây gặp biển", ko: "구름과 바다가 만나는 곳" },
        body: {
          en: "The legendary mountain road between Da Nang and Hue climbs through the clouds with the sea on one side and the jungle on the other, while the North–South train curls along the coast below. We stop at every viewpoint you like.",
          vi: "Con đèo huyền thoại nối Đà Nẵng và Huế, uốn lượn giữa mây với biển một bên, rừng một bên, còn đoàn tàu Bắc – Nam men theo bờ biển phía dưới. Chúng tôi dừng ở bất kỳ điểm ngắm cảnh nào bạn thích.",
          ko: "다낭과 후에를 잇는 전설적인 산길은 한쪽엔 바다, 한쪽엔 숲을 두고 구름 속을 오르고, 아래로는 남북 열차가 해안을 따라 굽이쳐 달려요. 원하시는 전망대마다 차를 세워 드려요.",
        },
        image: { file: "231fec8b496db4e645b84c3ee6588eec" },
      },
    ],
  },
  {
    id: "hoi-an",
    name: { en: "Hoi An", vi: "Hội An", ko: "호이안" },
    tagline: {
      en: "Lantern light on an old trading river",
      vi: "Ánh đèn lồng trên dòng sông thương cảng",
      ko: "옛 무역항 강물 위의 등불",
    },
    intro: {
      en: "A UNESCO-listed riverside town of yellow merchant houses, silk lanterns and quiet coconut waterways. Hoi An changes colour through the day — come for the soft afternoon light and stay until the river fills with candles.",
      vi: "Thị trấn ven sông được UNESCO công nhận, với những ngôi nhà vàng của thương nhân xưa, đèn lồng lụa và những rạch dừa yên ả. Hội An đổi màu theo từng giờ — hãy đến khi nắng chiều dịu và ở lại đến lúc dòng sông lung linh hoa đăng.",
      ko: "노란 상인 가옥과 비단 등불, 고요한 코코넛 수로가 어우러진 유네스코 세계유산 강변 마을이에요. 호이안은 시간마다 색이 바뀌어요. 부드러운 오후 햇살에 도착해 강물이 촛불로 가득 찰 때까지 머물러 보세요.",
    },
    distance: { en: "30 km · about 45 min from Da Nang", vi: "30 km · khoảng 45 phút từ Đà Nẵng", ko: "30km · 다낭에서 약 45분" },
    art: { file: "hoi-an-art", hasTitle: true },
    spots: [
      {
        name: { en: "Japanese Covered Bridge", vi: "Chùa Cầu", ko: "내원교(일본교)" },
        kicker: { en: "On the 20,000-dong note", vi: "In trên tờ tiền 20.000 đồng", ko: "2만 동 지폐 속 그곳" },
        body: {
          en: "The symbol of Hoi An, traditionally said to have been built by Japanese merchants around 400 years ago. As the lanterns come on, wooden boats gather beneath it and the whole scene turns gold.",
          vi: "Biểu tượng của Hội An, theo truyền thuyết do thương nhân Nhật Bản xây dựng khoảng 400 năm trước. Khi đèn lồng bật sáng, những chiếc thuyền gỗ tụ lại bên dưới và cả khung cảnh nhuộm một màu vàng óng.",
          ko: "약 400년 전 일본 상인들이 세웠다고 전해지는 호이안의 상징이에요. 등불이 켜지면 나무배들이 다리 아래로 모여들고 풍경 전체가 금빛으로 물들어요.",
        },
        image: { file: "40f6b077a3d4230e20d84726bba1b214" },
      },
      {
        name: { en: "The Ancient Town from above", vi: "Phố cổ nhìn từ trên cao", ko: "하늘에서 본 올드타운" },
        kicker: { en: "UNESCO World Heritage · 1999", vi: "Di sản Thế giới UNESCO · 1999", ko: "유네스코 세계유산 · 1999" },
        body: {
          en: "Mustard-yellow walls, moss-tiled roofs and narrow lanes that have barely changed since the 1800s. Walk them with your guide and hear the stories of the merchant families, assembly halls and temples behind each door.",
          vi: "Những bức tường vàng nghệ, mái ngói phủ rêu và con hẻm nhỏ gần như vẹn nguyên từ thế kỷ 19. Dạo bước cùng hướng dẫn viên để nghe câu chuyện về các gia đình thương nhân, hội quán và đền miếu sau mỗi cánh cửa.",
          ko: "겨자색 벽과 이끼 낀 기와지붕, 1800년대 이후 거의 변하지 않은 좁은 골목. 가이드와 함께 걸으며 문마다 숨은 상인 가문과 회관, 사당의 이야기를 들어 보세요.",
        },
        image: { file: "400c25616020f0a3804e6eec7d771a46" },
      },
      {
        name: { en: "Hoai River at blue hour", vi: "Sông Hoài lúc lên đèn", ko: "블루아워의 호아이강" },
        kicker: { en: "Best from 5:30 pm", vi: "Đẹp nhất từ 17:30", ko: "오후 5시 30분부터 가장 아름다워요" },
        body: {
          en: "As the sky turns deep blue, hundreds of little boats hung with lanterns drift along the river past the glowing old town. Hop on one for a slow ride — it is the postcard view of Hoi An.",
          vi: "Khi bầu trời chuyển xanh thẫm, hàng trăm chiếc thuyền nhỏ treo đèn lồng trôi trên sông, ngang qua phố cổ đang bừng sáng. Lên một chiếc thuyền và thong thả trôi — đó chính là tấm bưu thiếp của Hội An.",
          ko: "하늘이 짙은 파랑으로 물들면 등불을 단 작은 배 수백 척이 빛나는 올드타운을 지나 강을 떠다녀요. 배에 올라 천천히 흘러가 보세요. 호이안 엽서 속 바로 그 풍경이에요.",
        },
        image: { file: "6ab2d91e52a527917e36313043705895" },
      },
      {
        name: { en: "Floating a wish lantern", vi: "Thả hoa đăng cầu may", ko: "소원 등불 띄우기" },
        kicker: { en: "A Hoi An evening ritual", vi: "Nghi thức của đêm Hội An", ko: "호이안의 저녁 의식" },
        body: {
          en: "Light a small paper lantern, make a wish and set it on the water. Thousands of tiny flames drift away together — a simple, quiet moment our guests remember long after the trip.",
          vi: "Thắp một chiếc hoa đăng giấy nhỏ, nguyện một điều ước và thả xuống dòng sông. Hàng nghìn đốm lửa nhỏ cùng nhau trôi xa — khoảnh khắc giản dị, lặng lẽ mà khách của chúng tôi nhớ mãi sau chuyến đi.",
          ko: "작은 종이 등불에 불을 붙이고 소원을 빌어 물 위에 띄워 보세요. 수천 개의 작은 불빛이 함께 흘러가는, 여행이 끝난 뒤에도 오래 기억에 남는 소박하고 고요한 순간이에요.",
        },
        image: { file: "4b4cfffb0f9d5db23f466c210ce15b5c" },
      },
      {
        name: { en: "Silk lantern workshops", vi: "Xưởng đèn lồng lụa", ko: "비단 등불 공방" },
        kicker: { en: "Make your own to take home", vi: "Tự tay làm một chiếc mang về", ko: "직접 만들어 가져가세요" },
        body: {
          en: "Bamboo frames, bright silk and a craft passed down through generations. Watch the artisans at work or join a short class and carry home a lantern you made yourself.",
          vi: "Khung tre, lụa rực rỡ và một nghề truyền qua nhiều thế hệ. Xem nghệ nhân làm đèn hoặc tham gia lớp học ngắn để mang về chiếc đèn lồng do chính tay mình làm.",
          ko: "대나무 살과 화사한 비단, 대대로 이어진 손재주. 장인의 작업을 구경하거나 짧은 체험 수업에 참여해 직접 만든 등불을 가져가 보세요.",
        },
        image: { file: "33b596c2453c00260419e7daed357e37" },
      },
      {
        name: { en: "Bay Mau coconut forest", vi: "Rừng dừa Bảy Mẫu", ko: "바이머우 코코넛 숲" },
        kicker: { en: "Basket boats among the palms", vi: "Thúng chai giữa rừng dừa", ko: "야자수 사이 바구니 배" },
        body: {
          en: "Just outside town, round bamboo basket boats glide through channels lined with water coconut palms. The boatmen sing, spin the baskets and fold crabs from palm leaves for you.",
          vi: "Ngay ngoài phố cổ, những chiếc thúng chai tre lướt qua các con lạch hai bên rợp dừa nước. Người chèo hát hò, quay thúng và tết con cua bằng lá dừa tặng bạn.",
          ko: "시내에서 조금만 나가면, 둥근 대나무 바구니 배가 물야자로 둘러싸인 수로를 미끄러지듯 지나가요. 뱃사공이 노래하고, 배를 빙글빙글 돌리고, 야자잎으로 게를 접어 선물해 줘요.",
        },
        image: { file: "39cb5fbe353a5a00841ea8009a60b16c" },
      },
      {
        name: { en: "Cycling the rice fields", vi: "Đạp xe giữa đồng lúa", ko: "논길 자전거 여행" },
        kicker: { en: "The countryside, slowly", vi: "Chậm rãi về miền quê", ko: "천천히 만나는 시골 풍경" },
        body: {
          en: "Bright green paddies, water buffalo and herb gardens are only minutes from the old town. An easy morning ride on flat village lanes shows the gentle side of Quang Nam life.",
          vi: "Những cánh đồng lúa xanh mướt, đàn trâu và vườn rau thơm chỉ cách phố cổ vài phút. Một buổi sáng đạp xe nhẹ nhàng trên đường làng bằng phẳng cho bạn thấy nét bình yên của làng quê xứ Quảng.",
          ko: "올드타운에서 몇 분 거리에 초록빛 논과 물소, 허브 텃밭이 펼쳐져요. 평평한 마을 길을 가볍게 달리는 아침 라이딩으로 꽝남 시골의 평화로운 모습을 만나 보세요.",
        },
        image: { file: "4e7651e4b3bbe8829d3b075bed7b20b6" },
      },
    ],
  },
  {
    id: "hue",
    name: { en: "Hue", vi: "Huế", ko: "후에" },
    tagline: {
      en: "The imperial city on the Perfume River",
      vi: "Cố đô trầm mặc bên dòng sông Hương",
      ko: "향강 위의 황제의 도시",
    },
    intro: {
      en: "For more than 140 years Hue was the capital of the Nguyen emperors. Their citadel, riverside pagodas and grand tombs form a UNESCO World Heritage site that rewards a full, unhurried day — and a guide who can bring the stories to life.",
      vi: "Hơn 140 năm, Huế là kinh đô của các vua triều Nguyễn. Kinh thành, chùa chiền ven sông và những lăng tẩm uy nghi tạo nên Quần thể Di tích Cố đô Huế được UNESCO công nhận — xứng đáng một ngày trọn vẹn, thong thả, cùng người dẫn đường kể lại từng câu chuyện.",
      ko: "후에는 140년이 넘도록 응우옌 왕조의 수도였어요. 성곽과 강변 사찰, 웅장한 황릉이 유네스코 세계유산을 이루고 있어, 여유로운 하루와 이야기를 생생하게 들려줄 가이드가 있으면 더욱 빛나요.",
    },
    distance: { en: "About 100 km · 2–3 h from Da Nang", vi: "Khoảng 100 km · 2–3 giờ từ Đà Nẵng", ko: "약 100km · 다낭에서 2~3시간" },
    art: { file: "hue-art", hasTitle: true },
    spots: [
      {
        name: { en: "Imperial City & the Noon Gate", vi: "Đại Nội & Ngọ Môn", ko: "후에 황성과 응오몬(오문)" },
        kicker: { en: "Capital of the Nguyen dynasty, 1802–1945", vi: "Kinh đô triều Nguyễn, 1802–1945", ko: "응우옌 왕조의 수도, 1802~1945" },
        body: {
          en: "Behind moats and thick walls lies the emperors' city of palaces, gardens and lotus ponds. The Noon Gate, where the emperor appeared for great ceremonies, is still the grandest way in.",
          vi: "Sau hào nước và những bức tường dày là kinh thành của các vị vua với cung điện, vườn ngự và hồ sen. Ngọ Môn, nơi nhà vua xuất hiện trong các đại lễ, vẫn là lối vào uy nghi nhất.",
          ko: "해자와 두꺼운 성벽 너머에 궁전과 정원, 연못이 어우러진 황제의 도시가 있어요. 황제가 큰 의식 때 모습을 드러내던 응오몬은 지금도 가장 웅장한 입구예요.",
        },
        image: { file: "c4ae21f38b1eb3a489c8b7219d5c4cb8" },
      },
      {
        name: { en: "Thien Mu Pagoda", vi: "Chùa Thiên Mụ", ko: "티엔무 사원" },
        kicker: { en: "Founded in 1601", vi: "Xây dựng từ năm 1601", ko: "1601년 창건" },
        body: {
          en: "The seven-storey Phuoc Duyen tower rises above the Perfume River, the most beloved silhouette of Hue. Arrive by dragon boat for the classic approach, then wander the peaceful monastery gardens.",
          vi: "Tháp Phước Duyên bảy tầng vươn cao bên bờ sông Hương — hình bóng thân thương nhất của xứ Huế. Đến bằng thuyền rồng theo lối xưa, rồi thong thả dạo qua khu vườn chùa yên tĩnh.",
          ko: "향강 위로 솟은 7층 푸옥주옌 탑은 후에에서 가장 사랑받는 실루엣이에요. 용배를 타고 옛 방식대로 도착한 뒤 고요한 사찰 정원을 거닐어 보세요.",
        },
        image: commons(
          "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/ThienMuPagoda.jpg/1920px-ThienMuPagoda.jpg",
          "Lưu Ly",
          "Public domain",
        ),
      },
      {
        name: { en: "Tomb of Emperor Khai Dinh", vi: "Lăng Khải Định", ko: "카이딘 황릉" },
        kicker: { en: "Eleven years in the making", vi: "Mất 11 năm xây dựng", ko: "11년에 걸쳐 지은 황릉" },
        body: {
          en: "Built on a hillside between 1920 and 1931, it mixes Vietnamese, Chinese and European styles in dark stone and concrete. Climb the dragon-lined stairs past rows of mandarin statues to the palace at the top.",
          vi: "Được xây dựng trên sườn đồi từ năm 1920 đến 1931, lăng kết hợp phong cách Việt, Hoa và châu Âu bằng đá và bê tông sẫm màu. Leo những bậc thang có rồng uốn lượn, qua hàng tượng quan lại đến cung điện trên đỉnh.",
          ko: "1920년부터 1931년까지 언덕에 지어진 이 황릉은 베트남·중국·유럽 양식을 짙은 돌과 콘크리트로 엮어냈어요. 용 장식 계단을 따라 문무관 석상을 지나 꼭대기 궁전까지 올라가 보세요.",
        },
        image: { file: "12abe427ec1fddcbf8e42013de7ac5a9" },
      },
      {
        name: { en: "Thien Dinh Palace", vi: "Cung Thiên Định", ko: "티엔딘 궁" },
        kicker: { en: "Walls of porcelain and glass", vi: "Tường khảm sành sứ và thủy tinh", ko: "도자기와 유리로 꾸민 벽" },
        body: {
          en: "Inside Khai Dinh's tomb, every wall and ceiling is covered in mosaics made from broken porcelain and coloured glass — dragons, clouds, flowers and still-life scenes glittering around the emperor's gilded statue.",
          vi: "Bên trong lăng Khải Định, từng bức tường và trần nhà được khảm bằng mảnh sành sứ và thủy tinh màu — rồng, mây, hoa lá và tĩnh vật lấp lánh quanh pho tượng vua dát vàng.",
          ko: "카이딘 황릉 안쪽은 벽과 천장 전체가 깨진 도자기와 색유리 모자이크로 덮여 있어요. 용과 구름, 꽃과 정물이 금빛 황제상 주위에서 반짝여요.",
        },
        image: { file: "646d38251f658d7a1036cb708554f426" },
      },
      {
        name: { en: "Thuy Xuan incense village", vi: "Làng hương Thủy Xuân", ko: "투이쑤언 향 마을" },
        kicker: { en: "Bouquets of colour", vi: "Những bó hương rực rỡ", ko: "색색의 향 꽃다발" },
        body: {
          en: "Families still roll incense by hand here, then fan the bright red, yellow and pink sticks out in the sun to dry like giant flowers. Try rolling one yourself — and take the most colourful photo of your trip.",
          vi: "Các gia đình nơi đây vẫn se hương bằng tay, rồi xòe những bó tăm hương đỏ, vàng, hồng phơi nắng như những bông hoa khổng lồ. Thử tự tay se một nén — và chụp tấm ảnh rực rỡ nhất chuyến đi.",
          ko: "이곳 가족들은 지금도 손으로 향을 말아, 빨강·노랑·분홍 향대를 거대한 꽃처럼 펼쳐 햇볕에 말려요. 직접 향을 말아 보고 여행 중 가장 화려한 사진도 남겨 보세요.",
        },
        image: { file: "35f2468c8b1dc47ed8d584644d972786" },
      },
    ],
  },
  {
    id: "quang-binh",
    name: { en: "Quang Binh", vi: "Quảng Bình", ko: "꽝빈" },
    tagline: {
      en: "The kingdom of caves",
      vi: "Vương quốc hang động",
      ko: "동굴의 왕국",
    },
    intro: {
      en: "North of Hue, the limestone mountains of Phong Nha – Ke Bang hide some of the largest caves on Earth, including Son Doong, the world's biggest cave passage. Turquoise rivers, jungle and quiet beaches make it a two-day adventure worth the drive.",
      vi: "Phía bắc Huế, dãy núi đá vôi Phong Nha – Kẻ Bàng ẩn giấu những hang động thuộc hàng lớn nhất hành tinh, trong đó có Sơn Đoòng — hang động có lòng hang lớn nhất thế giới. Sông nước xanh ngọc, rừng nguyên sinh và bãi biển yên bình làm nên chuyến phiêu lưu hai ngày đáng để đi.",
      ko: "후에 북쪽, 퐁냐깨방의 석회암 산맥에는 세계 최대 동굴 통로인 선둥 동굴을 비롯해 지구에서 가장 큰 동굴들이 숨어 있어요. 옥빛 강과 정글, 한적한 해변까지 더해져 1박 2일 여행으로 떠날 만한 곳이에요.",
    },
    distance: { en: "About 300 km · best as a 2-day trip", vi: "Khoảng 300 km · nên đi 2 ngày", ko: "약 300km · 1박 2일 추천" },
    art: { file: "quang-binh-art", hasTitle: true },
    spots: [
      {
        name: { en: "Phong Nha – Ke Bang National Park", vi: "Vườn quốc gia Phong Nha – Kẻ Bàng", ko: "퐁냐깨방 국립공원" },
        kicker: { en: "UNESCO World Heritage", vi: "Di sản Thiên nhiên Thế giới UNESCO", ko: "유네스코 세계자연유산" },
        body: {
          en: "Jagged karst peaks covered in rainforest roll to the horizon along the border with Laos. The road through the park is one of the most beautiful drives in Vietnam, with misty valleys at every turn.",
          vi: "Những đỉnh núi đá vôi lởm chởm phủ rừng nhiệt đới trải dài đến tận chân trời dọc biên giới Việt – Lào. Con đường xuyên vườn quốc gia là một trong những cung đường đẹp nhất Việt Nam, mỗi khúc cua lại hiện ra thung lũng mờ sương.",
          ko: "열대우림으로 뒤덮인 뾰족한 카르스트 봉우리가 라오스 국경을 따라 지평선까지 이어져요. 공원을 가로지르는 길은 베트남에서 손꼽히는 드라이브 코스로, 굽이마다 안개 낀 계곡이 펼쳐져요.",
        },
        image: commons(
          "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Limestone_mountains_viewed_from_the_path_to_Paradise_Cave.jpg/1920px-Limestone_mountains_viewed_from_the_path_to_Paradise_Cave.jpg",
          "Tht481",
          "CC BY-SA 4.0",
        ),
      },
      {
        name: { en: "Phong Nha Cave by boat", vi: "Động Phong Nha bằng thuyền", ko: "배로 들어가는 퐁냐 동굴" },
        kicker: { en: "Up the emerald Son River", vi: "Ngược dòng sông Son xanh ngọc", ko: "에메랄드빛 손강을 따라" },
        body: {
          en: "A wooden boat carries you up the calm Son River, past villages and cliffs, until the mountain opens into a dark cave mouth. The engine stops, and the boatmen row you silently inside.",
          vi: "Chiếc thuyền gỗ đưa bạn ngược dòng sông Son êm đềm, qua làng mạc và vách núi, cho đến khi ngọn núi mở ra cửa hang tối thẳm. Máy thuyền tắt, người lái lặng lẽ chèo đưa bạn vào trong.",
          ko: "나무배를 타고 잔잔한 손강을 거슬러 마을과 절벽을 지나면, 산이 열리며 어두운 동굴 입구가 나타나요. 엔진이 꺼지고 뱃사공이 조용히 노를 저어 안으로 들어가요.",
        },
        image: commons("https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Phongnhakebang2.jpg/1920px-Phongnhakebang2.jpg", "Genghiskhanviet", "Public domain"),
      },
      {
        name: { en: "The underground river", vi: "Dòng sông ngầm trong lòng núi", ko: "산속을 흐르는 지하 강" },
        kicker: { en: "Lit by lanterns, deep in the rock", vi: "Lung linh ánh đèn trong lòng đá", ko: "바위 깊은 곳, 은은한 불빛" },
        body: {
          en: "Inside, the river flows on through halls of stalactites shaped like lions, Buddhas and fairy gardens. The water is so clear and still that the cave roof seems to float beneath the boat.",
          vi: "Bên trong, dòng sông tiếp tục chảy qua những khoang thạch nhũ mang hình sư tử, tượng Phật và vườn tiên. Mặt nước trong và tĩnh đến mức trần hang như trôi bồng bềnh dưới mạn thuyền.",
          ko: "동굴 안에서도 강은 사자와 부처, 선녀의 정원을 닮은 종유석 사이로 계속 흘러요. 물이 너무 맑고 고요해 동굴 천장이 배 아래에 떠 있는 것처럼 보여요.",
        },
        image: commons(
          "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/S%C3%B4ng_Son_ch%E1%BA%A3y_trong_hang.jpg/1920px-S%C3%B4ng_Son_ch%E1%BA%A3y_trong_hang.jpg",
          "Bùi Thụy Đào Nguyên",
          "CC BY-SA 3.0",
        ),
      },
      {
        name: { en: "Paradise Cave", vi: "Động Thiên Đường", ko: "천국 동굴(티엔드엉)" },
        kicker: { en: "A wooden boardwalk into a cathedral of stone", vi: "Lối gỗ dẫn vào thánh đường đá", ko: "돌의 대성당으로 이어진 나무 길" },
        body: {
          en: "Discovered only in 2005 and more than 30 km long, Paradise Cave is a world of glittering white stalagmites. A gentle boardwalk takes you deep inside, with soft lights revealing chamber after chamber.",
          vi: "Chỉ mới được phát hiện năm 2005 và dài hơn 30 km, động Thiên Đường là thế giới của những khối thạch nhũ trắng lấp lánh. Lối đi bằng gỗ nhẹ nhàng đưa bạn vào sâu bên trong, ánh đèn dịu soi sáng hết khoang này đến khoang khác.",
          ko: "2005년에야 발견된 길이 30km가 넘는 천국 동굴은 반짝이는 하얀 석순의 세계예요. 완만한 나무 데크를 따라 깊숙이 들어가면 은은한 조명이 방 하나하나를 비춰 줘요.",
        },
        image: commons(
          "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/Cueva_Para%C3%ADso%2C_Parque_Nacional_Phong_Nha_-_Ke_Bang%2C_Vietnam_%2841309962172%29.jpg/1920px-Cueva_Para%C3%ADso%2C_Parque_Nacional_Phong_Nha_-_Ke_Bang%2C_Vietnam_%2841309962172%29.jpg",
          "Edgardo W. Olivera",
          "CC BY 2.0",
        ),
      },
      {
        name: { en: "Nhat Le Beach, Dong Hoi", vi: "Biển Nhật Lệ – Đồng Hới", ko: "동허이 녓레 해변" },
        kicker: { en: "Sunrise over the East Sea", vi: "Bình minh trên biển Đông", ko: "동해 위로 떠오르는 해" },
        body: {
          en: "End the adventure on a long, quiet beach of golden sand, where purple morning-glory flowers creep over the dunes. Fresh seafood in Dong Hoi and a slow sunrise walk are the perfect reward after the caves.",
          vi: "Khép lại chuyến phiêu lưu trên bãi biển dài, yên tĩnh với cát vàng mịn, nơi những bông rau muống biển tím trải trên đồi cát. Hải sản tươi ở Đồng Hới và một buổi dạo bộ đón bình minh là phần thưởng tuyệt vời sau những hang động.",
          ko: "보랏빛 갯메꽃이 모래언덕을 덮은 길고 한적한 황금빛 해변에서 모험을 마무리해요. 동허이의 싱싱한 해산물과 느긋한 일출 산책은 동굴 탐험 뒤의 완벽한 보상이에요.",
        },
        image: commons(
          "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/Rau_mu%E1%BB%91ng_bi%E1%BB%83n_%E1%BB%9F_Nh%E1%BA%ADt_L%E1%BB%87.jpg/1920px-Rau_mu%E1%BB%91ng_bi%E1%BB%83n_%E1%BB%9F_Nh%E1%BA%ADt_L%E1%BB%87.jpg",
          "Bùi Thụy Đào Nguyên",
          "CC BY-SA 3.0",
        ),
      },
    ],
  },
];

// The second wave of stops goes after the first, so each stop keeps its position (= its photo file number).
for (const g of guideSeeds) g.spots.push(...(moreSpots[g.id] ?? []));
