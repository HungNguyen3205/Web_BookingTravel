import { translator, type Locale } from "@/lib/i18n";
import { GOOGLE_REVIEW_URL } from "@/lib/market";
import { GoogleReviewStars } from "./google-review-stars";

const LETTERS: [string, string][] = [
  ["G", "#4285f4"],
  ["o", "#ea4335"],
  ["o", "#fbbc04"],
  ["g", "#4285f4"],
  ["l", "#34a853"],
  ["e", "#ea4335"],
];

/** Score shown at rest (fixed — no Places API). */
const RATING = 5;

/**
 * "Google ★ Review Rating" card above every footer. At rest the stars show a full 5.0;
 * guests tap or drag across them to pick a score, and letting go opens the Google "write a review" page.
 */
export function GoogleReview({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <section className="g-review" aria-labelledby="g-review-title">
      <div className="g-review-head">
        <a className="g-review-word" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" translate="no" aria-hidden="true" tabIndex={-1}>
          {LETTERS.map(([ch, color], i) => (
            <span key={i} style={{ color }}>
              {ch}
            </span>
          ))}
        </a>
        <h2 id="g-review-title" className="g-review-title">
          {RATING.toFixed(1)} <span className="g-review-label">{t("Review Rating", "Đánh giá", "리뷰 평점")}</span>
        </h2>
      </div>
      <GoogleReviewStars
        url={GOOGLE_REVIEW_URL}
        rating={RATING}
        labels={{
          group: t("Rate us on Google", "Đánh giá chúng tôi trên Google", "Google에서 평가하기"),
          hint: t("Drag or tap a star to rate us", "Kéo hoặc chạm sao để đánh giá", "별을 눌러 평가해 주세요"),
          release: t("let go to review", "thả tay để gửi", "손을 떼면 이동"),
          thanks: t("Thank you! Finish in the Google tab.", "Cảm ơn anh/chị! Hoàn tất ở tab Google nhé.", "감사합니다! Google 탭에서 완료해 주세요."),
          words: [
            t("Poor", "Chưa tốt", "별로예요"),
            t("Fair", "Tạm được", "그저 그래요"),
            t("Good", "Tốt", "좋아요"),
            t("Very good", "Rất tốt", "아주 좋아요"),
            t("Excellent!", "Tuyệt vời!", "최고예요!"),
          ],
          stars: [1, 2, 3, 4, 5].map((n) => t(`${n} star${n > 1 ? "s" : ""}`, `${n} sao`, `별 ${n}개`)),
        }}
      />
    </section>
  );
}
