// Default catalog — copied from the legacy catalog.mjs. Used only when the tables are empty.
import type { itineraryDays, services, siteSettings } from "./schema";

export const defaultServices: (typeof services.$inferInsert)[] = [
  {
    "id": "5-day",
    "type": "tour",
    "name": "Central Vietnam Private Tour",
    "nameVi": "Tour riêng miền Trung",
    "duration": "5 days",
    "durationVi": "5 ngày",
    "description": "Da Nang • Hoi An • Hue",
    "descriptionVi": "Đà Nẵng • Hội An • Huế",
    "image": "day-3.webp",
    "price": null,
    "active": true,
    "sortOrder": 0
  },
  {
    "id": "heritage",
    "type": "tour",
    "name": "Hoi An & Heritage Discovery",
    "nameVi": "Khám phá di sản Hội An",
    "duration": "1 day",
    "durationVi": "1 ngày",
    "description": "Marble Mountains, My Son & Hoi An",
    "descriptionVi": "Ngũ Hành Sơn, Mỹ Sơn và Hội An",
    "image": "day-2.webp",
    "price": null,
    "active": true,
    "sortOrder": 1
  },
  {
    "id": "bana",
    "type": "tour",
    "name": "Ba Na Hills & Golden Bridge",
    "nameVi": "Bà Nà Hills & Cầu Vàng",
    "duration": "1 day",
    "durationVi": "1 ngày",
    "description": "Golden Bridge & French Village",
    "descriptionVi": "Cầu Vàng và làng Pháp",
    "image": "day-3.webp",
    "price": null,
    "active": true,
    "sortOrder": 2
  },
  {
    "id": "hue",
    "type": "tour",
    "name": "Hue Imperial City",
    "nameVi": "Cố đô Huế",
    "duration": "1 day",
    "durationVi": "1 ngày",
    "description": "Hai Van Pass and Imperial heritage",
    "descriptionVi": "Đèo Hải Vân và di sản cố đô",
    "image": "day-4.webp",
    "price": null,
    "active": true,
    "sortOrder": 3
  },
  {
    "id": "danang",
    "type": "tour",
    "name": "Da Nang & Son Tra",
    "nameVi": "Đà Nẵng & Sơn Trà",
    "duration": "1 day",
    "durationVi": "1 ngày",
    "description": "Lady Buddha and Son Tra Marina",
    "descriptionVi": "Chùa Linh Ứng và Sơn Trà Marina",
    "image": "day-5.webp",
    "price": null,
    "active": true,
    "sortOrder": 4
  },
  {
    "id": "airport",
    "type": "transfer",
    "name": "Airport Transfer",
    "nameVi": "Đưa đón sân bay",
    "duration": "Flexible",
    "durationVi": "Linh hoạt",
    "description": "Da Nang airport to your hotel",
    "descriptionVi": "Sân bay Đà Nẵng đến khách sạn",
    "image": "day-1.webp",
    "price": null,
    "active": true,
    "sortOrder": 5
  },
  {
    "id": "private-car",
    "type": "transfer",
    "name": "Private Car Service",
    "nameVi": "Thuê xe riêng",
    "duration": "Flexible",
    "durationVi": "Linh hoạt",
    "description": "4, 7 and 16-seater vehicles",
    "descriptionVi": "Xe 4, 7 và 16 chỗ",
    "image": "brand.webp",
    "price": null,
    "active": true,
    "sortOrder": 6
  },
  {
    "id": "custom",
    "type": "tour",
    "name": "Tailor-Made Tour",
    "nameVi": "Tour theo yêu cầu",
    "duration": "Flexible",
    "durationVi": "Linh hoạt",
    "description": "Your journey, your pace",
    "descriptionVi": "Hành trình theo ý bạn",
    "image": "mr-lam.webp",
    "price": null,
    "active": true,
    "sortOrder": 7
  }
];

export const defaultItinerary: (typeof itineraryDays.$inferInsert)[] = [
  {
    "serviceId": "5-day",
    "dayNumber": 1,
    "title": "Welcome to Da Nang",
    "titleVi": "Chào mừng đến Đà Nẵng",
    "details": "Airport pickup, hotel check-in and rest",
    "detailsVi": "Đón sân bay, nhận phòng và nghỉ ngơi",
    "image": "day-1.webp"
  },
  {
    "serviceId": "5-day",
    "dayNumber": 2,
    "title": "Heritage discovery",
    "titleVi": "Khám phá di sản",
    "details": "Marble Mountains, My Son Sanctuary, coconut basket boat, Hoi An Ancient Town & lanterns",
    "detailsVi": "Ngũ Hành Sơn, Mỹ Sơn, thuyền thúng, phố cổ Hội An và đèn lồng",
    "image": "day-2.webp"
  },
  {
    "serviceId": "5-day",
    "dayNumber": 3,
    "title": "Ba Na Hills",
    "titleVi": "Bà Nà Hills",
    "details": "Golden Bridge, French Village, Wax Museum, Fantasy Park and roller coaster",
    "detailsVi": "Cầu Vàng, làng Pháp, bảo tàng sáp, Fantasy Park và tàu lượn",
    "image": "day-3.webp"
  },
  {
    "serviceId": "5-day",
    "dayNumber": 4,
    "title": "Discover Hue",
    "titleVi": "Khám phá Huế",
    "details": "Hai Van Pass, Lap An Lagoon, Imperial City, Khai Dinh Tomb, Thien Mu Pagoda & incense village",
    "detailsVi": "Đèo Hải Vân, đầm Lập An, Đại Nội, lăng Khải Định, chùa Thiên Mụ và làng hương",
    "image": "day-4.webp"
  },
  {
    "serviceId": "5-day",
    "dayNumber": 5,
    "title": "Farewell Da Nang",
    "titleVi": "Tạm biệt Đà Nẵng",
    "details": "Linh Ung Pagoda, Son Tra Marina and airport transfer",
    "detailsVi": "Chùa Linh Ứng, Sơn Trà Marina và tiễn sân bay",
    "image": "day-5.webp"
  }
];

export const defaultSettings: typeof siteSettings.$inferInsert = {
  "id": "site",
  "brand": "Da Nang Driver-Guide",
  "phone": "+84 788 989 234",
  "whatsapp": "84788989234",
  "zalo": "0788989234",
  "contact": "Mr. Lam",
  "hero": "Discover Central Vietnam your way",
  "heroVi": "Khám phá miền Trung theo cách của bạn",
  "description": "Private tours & premium car services in Da Nang, Hoi An & Hue",
  "descriptionVi": "Tour riêng và xe du lịch cao cấp tại Đà Nẵng, Hội An và Huế"
};
