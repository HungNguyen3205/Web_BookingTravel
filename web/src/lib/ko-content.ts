/**
 * Korean text for catalog content that lives in the database (which stores English + Vietnamese only).
 * Keyed by service id / itinerary day. Anything missing here falls back to English on /ko.
 * When a tour is renamed in the admin, update its Korean line here too.
 */
type Text = { name?: string; duration?: string; description?: string };

const durations: Record<string, string> = {
  "5 days": "5일",
  "1 day": "1일",
  Flexible: "자유 일정",
};

export const koServices: Record<string, Text> = {
  "5-day": { name: "중부 베트남 프라이빗 투어", description: "다낭 • 호이안 • 후에" },
  heritage: { name: "호이안 & 세계유산 탐방", description: "오행산, 미선 유적, 호이안 구시가지" },
  bana: { name: "바나힐 & 골든브릿지", description: "골든브릿지와 프렌치 빌리지" },
  hue: { name: "후에 황궁 투어", description: "하이번 고개와 응우옌 왕조 유산" },
  danang: { name: "다낭 & 선짜 반도", description: "린응사 해수관음상과 선짜 마리나" },
  airport: { name: "공항 픽업·샌딩", description: "다낭 공항에서 호텔까지" },
  "private-car": { name: "프라이빗 차량 렌트", description: "4인승 · 7인승 · 16인승 차량" },
  custom: { name: "맞춤형 투어", description: "나만의 일정, 나만의 속도" },
};

export const koDays: Record<number, { title: string; details: string }> = {
  1: { title: "다낭에 오신 것을 환영합니다", details: "공항 픽업, 호텔 체크인 후 휴식" },
  2: { title: "세계유산 탐방", details: "오행산, 미선 유적, 바구니배 체험, 호이안 구시가지와 등불 야경" },
  3: { title: "바나힐", details: "골든브릿지, 프렌치 빌리지, 밀랍 박물관, 판타지 파크와 알파인 코스터" },
  4: { title: "후에 탐방", details: "하이번 고개, 랍안 석호, 후에 황궁, 카이딘 황릉, 티엔무 사원과 향 마을" },
  5: { title: "안녕, 다낭", details: "린응사, 선짜 마리나, 공항 샌딩" },
};

export const koSettings = {
  hero: "당신만의 방식으로 만나는 베트남 중부",
  description: "다낭 · 호이안 · 후에 프라이빗 투어와 프리미엄 차량 서비스",
};

export const koService = (id: string, duration?: string | null): Text => ({
  ...koServices[id],
  duration: duration ? durations[duration] : undefined,
});
