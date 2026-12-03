/**
 * "Video" reel — vertical videos that play right on the page (Reels / Shorts style).
 *
 * Add a video by adding an entry below. Three kinds of source:
 *  - src:      an .mp4 in web/public/videos (vertical 9:16, H.264, ideally ≤ 15 MB). Plays muted on the card
 *              while it is on screen; tapping opens the full player with sound.        → best experience
 *  - youtube:  the id of a YouTube Short / video (the part after /shorts/ or ?v=).
 *  - facebook: the full URL of a PUBLIC Facebook video or reel.
 * YouTube / Facebook cards show the poster and play in the full player.
 * `poster` is a file in web/public (e.g. "videos/hoi-an-lanterns.jpg" or "images/places/hoi-an.jpg").
 * The sample clips are royalty-free stock (see public/videos/CREDITS.md) — replace them with Mr. Lam's own trips.
 */
type L3 = { en: string; vi: string; ko: string };

export type Video = {
  id: string;
  src?: string;
  youtube?: string;
  facebook?: string;
  poster: string;
  title: L3;
  place: L3;
  /** Tour id the "Book this" button opens. */
  book: string;
};

export const videos: Video[] = [
  {
    id: "hoi-an-night",
    src: "/videos/hoi-an-lanterns.mp4",
    poster: "/videos/hoi-an-lanterns.jpg",
    title: { en: "When Hoi An lights up", vi: "Khi Hội An lên đèn", ko: "호이안에 불이 켜지면" },
    place: { en: "Hoi An", vi: "Hội An", ko: "호이안" },
    book: "heritage",
  },
  {
    id: "golden-bridge",
    src: "/videos/golden-bridge.mp4",
    poster: "/videos/golden-bridge.jpg",
    title: { en: "Above the clouds at Ba Na", vi: "Trên mây ở Bà Nà", ko: "구름 위의 바나힐" },
    place: { en: "Ba Na Hills", vi: "Bà Nà Hills", ko: "바나힐" },
    book: "bana",
  },
  {
    id: "basket-boat",
    src: "/videos/basket-boat.mp4",
    poster: "/videos/basket-boat.jpg",
    title: { en: "Spinning in a basket boat", vi: "Xoay vòng thuyền thúng", ko: "빙글빙글 바구니배" },
    place: { en: "Cam Thanh, Hoi An", vi: "Cẩm Thanh, Hội An", ko: "호이안 껌타인" },
    book: "heritage",
  },
  {
    id: "da-nang-beach",
    src: "/videos/da-nang-beach.mp4",
    poster: "/videos/da-nang-beach.jpg",
    title: { en: "Morning on Da Nang's coast", vi: "Buổi sáng biển Đà Nẵng", ko: "다낭 해변의 아침" },
    place: { en: "Da Nang", vi: "Đà Nẵng", ko: "다낭" },
    book: "danang",
  },
  {
    id: "mountain-road",
    src: "/videos/mountain-road.mp4",
    poster: "/videos/mountain-road.jpg",
    title: { en: "The road is the journey", vi: "Con đường cũng là hành trình", ko: "길 자체가 여행이 되는 곳" },
    place: { en: "Coastal road", vi: "Đường ven biển", ko: "해안 도로" },
    book: "hue",
  },
  {
    id: "street-food",
    src: "/videos/vietnam-street-food.mp4",
    poster: "/videos/vietnam-street-food.jpg",
    title: { en: "Taste like a local", vi: "Ăn như người địa phương", ko: "현지인처럼 맛보기" },
    place: { en: "Central Vietnam", vi: "Miền Trung", ko: "베트남 중부" },
    book: "custom",
  },
];
