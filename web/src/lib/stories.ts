/**
 * "Stories" reel on the home page — short vertical videos, Redwell-style.
 *
 * Adding a video:
 *  - Self-hosted (best: autoplays muted while scrolling): put an .mp4 (vertical 9:16, ≤ 15 MB, H.264)
 *    in web/public/videos/ and set `video: "/videos/your-file.mp4"`.
 *  - Facebook: set `facebook` to the post/reel URL (must be public). The card opens it in a player.
 *  - Neither: the poster image is shown with a slow cinematic zoom.
 * `poster` is a file in web/public/images/. `book` pre-selects that service in the booking form.
 */
export type StoryCategory = "heritage" | "nature" | "culture" | "road";

export type Story = {
  id: string;
  category: StoryCategory;
  poster: string;
  video?: string;
  facebook?: string;
  title: { en: string; vi: string; ko: string };
  cta: { en: string; vi: string; ko: string };
  book: string;
};

export const storyCategories: { id: StoryCategory; en: string; vi: string; ko: string }[] = [
  { id: "heritage", en: "Heritage", vi: "Di sản", ko: "세계유산" },
  { id: "nature", en: "Nature", vi: "Thiên nhiên", ko: "자연" },
  { id: "culture", en: "Culture & food", vi: "Văn hoá & ẩm thực", ko: "문화 & 미식" },
  { id: "road", en: "On the road", vi: "Trên đường đi", ko: "드라이브" },
];

export const stories: Story[] = [
  {
    id: "hoi-an-lanterns",
    category: "heritage",
    poster: "places/hoi-an.jpg",
    title: { en: "Lantern night in Hoi An", vi: "Đêm đèn lồng Hội An", ko: "호이안 등불의 밤" },
    cta: { en: "Heritage tour", vi: "Tour di sản", ko: "유산 투어" },
    book: "heritage",
  },
  {
    id: "golden-bridge",
    category: "nature",
    poster: "places/ba-na-hills-2.jpg",
    title: { en: "Walking the Golden Bridge", vi: "Dạo bước Cầu Vàng", ko: "골든브릿지 위를 걷다" },
    cta: { en: "Ba Na Hills", vi: "Bà Nà Hills", ko: "바나힐" },
    book: "bana",
  },
  {
    id: "hai-van-pass",
    category: "road",
    poster: "places/hai-van-pass.jpg",
    title: { en: "Over the Hai Van Pass", vi: "Vượt đèo Hải Vân", ko: "하이번 고개를 넘어" },
    cta: { en: "Hue day trip", vi: "Tour Huế", ko: "후에 투어" },
    book: "hue",
  },
  {
    id: "imperial-hue",
    category: "heritage",
    poster: "places/hue-2.jpg",
    title: { en: "Secrets of Imperial Hue", vi: "Bí mật cố đô Huế", ko: "후에 황궁의 비밀" },
    cta: { en: "Hue Imperial City", vi: "Cố đô Huế", ko: "후에 황궁" },
    book: "hue",
  },
  {
    id: "son-tra-sunrise",
    category: "nature",
    poster: "places/son-tra-2.jpg",
    title: { en: "Sunrise over Son Tra", vi: "Bình minh Sơn Trà", ko: "선짜 반도의 일출" },
    cta: { en: "Da Nang & Son Tra", vi: "Đà Nẵng & Sơn Trà", ko: "다낭 & 선짜" },
    book: "danang",
  },
  {
    id: "with-mr-lam",
    category: "culture",
    poster: "mr-lam.webp",
    title: { en: "A day with Mr. Lam", vi: "Một ngày cùng Mr. Lam", ko: "람 기사님과 함께한 하루" },
    cta: { en: "Tailor-made tour", vi: "Tour theo yêu cầu", ko: "맞춤형 투어" },
    book: "custom",
  },
  {
    id: "airport-welcome",
    category: "road",
    poster: "places/da-nang-2.jpg",
    title: { en: "Welcome to Da Nang", vi: "Chào mừng đến Đà Nẵng", ko: "다낭에 오신 것을 환영합니다" },
    cta: { en: "Airport transfer", vi: "Đưa đón sân bay", ko: "공항 픽업" },
    book: "airport",
  },
];
