import Image from "next/image";
import Link from "next/link";
import type { Catalog } from "@/lib/catalog";
import { translator, type Locale } from "@/lib/i18n";
import { contactLinks, EMAIL, href, YEARS_EXPERIENCE } from "@/lib/market";
import { Icon, type IconName } from "../icons";
import { GdCta } from "./blocks";

/**
 * Our team: the owner's own text about the driver-guide team — professional tourism knowledge and
 * guiding qualifications, flexible private trips, value over price — then Mr. Lam as the coordinator.
 * Copy comes from the owner (2026-12-08); nothing here is invented.
 */
export function TeamPageView({ locale, settings }: { locale: Locale; settings: Catalog["settings"] }) {
  const t = translator(locale);
  const links = contactLinks(settings);
  const consult = href(locale, "consult");
  const Y = YEARS_EXPERIENCE;

  const features: [IconName, string, string][] = [
    [
      "compass",
      t("Professional tourism knowledge", "Kiến thức du lịch chuyên nghiệp", "전문적인 관광 지식"),
      t(
        "Understand the history, culture, traditions and stories behind every destination.",
        "Hiểu lịch sử, văn hóa, phong tục và những câu chuyện phía sau mỗi điểm đến.",
        "모든 여행지에 담긴 역사, 문화, 전통과 이야기를 이해합니다.",
      ),
    ],
    [
      "car",
      t("Experienced driver-guides", "Tài xế kiêm HDV giàu kinh nghiệm", "경험 많은 드라이버 가이드"),
      t(
        "A safe, comfortable journey with people who know Central Vietnam inside out.",
        "Hành trình an toàn, thoải mái cùng những người hiểu miền Trung tường tận.",
        "중부 베트남을 속속들이 아는 사람들과 안전하고 편안하게 여행하세요.",
      ),
    ],
    [
      "shield",
      t("Professional guiding qualifications", "Chứng chỉ hướng dẫn chuyên nghiệp", "전문 가이드 자격"),
      t(
        "Our qualified international tour guides bring professional knowledge and confidence to your journey.",
        "Đội ngũ HDV quốc tế có thẻ hành nghề mang đến kiến thức chuyên môn và sự tự tin cho hành trình của bạn.",
        "자격을 갖춘 국제 가이드가 전문 지식과 자신감으로 여행을 함께합니다.",
      ),
    ],
    [
      "route",
      t("Flexible private itineraries", "Lịch trình riêng linh hoạt", "유연한 프라이빗 일정"),
      t(
        "Travel at your own pace, without the pressure of fixed group schedules.",
        "Đi theo nhịp của riêng bạn, không bị gò bó bởi lịch trình đoàn cố định.",
        "정해진 단체 일정의 부담 없이 나만의 속도로 여행하세요.",
      ),
    ],
    [
      "pin",
      t("Authentic local experiences", "Trải nghiệm bản địa đích thực", "진짜 현지 체험"),
      t(
        "Local restaurants, traditional villages, hidden gems and places ordinary visitors might miss.",
        "Quán ăn địa phương, làng nghề truyền thống, những góc ẩn mình mà du khách thông thường dễ bỏ lỡ.",
        "현지 식당, 전통 마을, 숨은 명소 등 일반 여행자가 놓치기 쉬운 곳을 만나보세요.",
      ),
    ],
    [
      "chat",
      t("Personalized hospitality", "Sự hiếu khách tận tâm", "맞춤형 환대"),
      t(
        "We treat every guest as a valued friend, not simply another booking.",
        "Chúng tôi xem mỗi vị khách là một người bạn quý, không đơn thuần là một lượt đặt tour.",
        "모든 고객을 단순한 예약이 아닌 소중한 친구로 대합니다.",
      ),
    ],
  ];

  const value = [
    t("Local knowledge", "Am hiểu địa phương", "현지 지식"),
    t("Professional guidance", "Hướng dẫn chuyên nghiệp", "전문 가이드"),
    t("Flexibility", "Sự linh hoạt", "유연함"),
    t("Personal attention", "Quan tâm riêng từng khách", "세심한 배려"),
    t("A team that genuinely cares", "Một đội ngũ thật lòng quan tâm", "진심으로 마음 쓰는 팀"),
  ];

  return (
    <div className="gd-page tm-page">
      {/* ---------- hero ---------- */}
      <section className="sv-hero tm-hero">
        <div className="sv-hero-sky" aria-hidden="true">
          <i className="gd-cloud is-a" />
          <i className="gd-cloud is-b" />
        </div>
        <div className="gd-wrap sv-hero-grid">
          <div>
            <nav className="gd-crumbs" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
              <span>
                <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
              </span>
              <span>
                <span aria-current="page">{t("Our team", "Đội ngũ", "우리 팀")}</span>
              </span>
            </nav>
            <p className="gd-thero-script">{t("Da Nang Private Driver-Guide", "Da Nang Private Driver-Guide", "Da Nang Private Driver-Guide")}</p>
            <h1>
              {t("More than a driver. More than a guide.", "Hơn cả một tài xế. Hơn cả một hướng dẫn viên.", "기사 그 이상. 가이드 그 이상.")}{" "}
              <em>{t("A professional travel experience.", "Một trải nghiệm du lịch chuyên nghiệp.", "프로페셔널한 여행 경험.")}</em>
            </h1>
            <ul className="tm-pills">
              <li>{t(`${Y} years of experience`, `${Y} năm kinh nghiệm`, `${Y}년 경력`)}</li>
              <li>{t("Professional knowledge", "Kiến thức chuyên môn", "전문 지식")}</li>
              <li>{t("Genuine Vietnamese hospitality", "Lòng hiếu khách Việt Nam", "진심 어린 베트남식 환대")}</li>
            </ul>
            <div className="sv-hero-actions">
              <Link className="gd-btn" href={consult}>
                {t("Plan my trip", "Lên lịch trình", "여행 상담")} <Icon name="arrow" />
              </Link>
              <a className="sv-btn-ghost" href={links.whatsapp} target="_blank" rel="noopener">
                WhatsApp / Zalo
              </a>
            </div>
          </div>
          <figure className="tm-hero-photo">
            <Image
              src="/images/places/hai-van-pass.jpg"
              alt={t("The coastal road over Hai Van Pass", "Cung đường ven biển trên đèo Hải Vân", "하이번 고개의 해안 도로")}
              fill
              sizes="(max-width: 1020px) 90vw, 520px"
              priority
            />
            <figcaption className="tm-badge">
              <b>{Y}+</b>
              <small>{t("years in tourism", "năm trong nghề du lịch", "년 관광 경력")}</small>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- introduction ---------- */}
      <section className="gd-sec">
        <div className="gd-wrap tm-intro">
          <p className="gd-kicker">{t("Who we are", "Chúng tôi là ai", "우리는 누구인가")}</p>
          <p className="tm-lead">
            {t(
              "We are proud to introduce a professional team of experienced driver-guides in Central Vietnam — tourism professionals who share one passion: delivering exceptional, meaningful and memorable travel experiences.",
              "Chúng tôi tự hào giới thiệu đội ngũ tài xế kiêm hướng dẫn viên chuyên nghiệp, giàu kinh nghiệm tại miền Trung Việt Nam — những người làm du lịch có chung một niềm đam mê: mang đến những chuyến đi xuất sắc, ý nghĩa và đáng nhớ.",
              "중부 베트남의 경험 많은 전문 드라이버 가이드 팀을 소개합니다. 특별하고 의미 있으며 기억에 남는 여행을 선사한다는 하나의 열정을 공유하는 관광 전문가들입니다.",
            )}
          </p>
          <div className="tm-cols">
            <p>
              {t(
                `With up to ${Y} years of experience in the tourism industry, our team understands that a truly wonderful journey is about much more than simply getting from one destination to another.`,
                `Với tới ${Y} năm kinh nghiệm trong ngành du lịch, chúng tôi hiểu rằng một hành trình tuyệt vời không chỉ đơn giản là đi từ điểm này đến điểm khác.`,
                `관광업계에서 최대 ${Y}년의 경험을 쌓은 우리 팀은 멋진 여행이란 단순히 한 곳에서 다른 곳으로 이동하는 것 이상임을 잘 알고 있습니다.`,
              )}
            </p>
            <p>
              {t(
                "It is about discovering local culture, understanding history, experiencing authentic Vietnamese life, and creating unforgettable memories along the way.",
                "Đó là khám phá văn hóa địa phương, hiểu về lịch sử, trải nghiệm đời sống Việt Nam chân thực và tạo nên những kỷ niệm khó quên trên mỗi chặng đường.",
                "현지 문화를 발견하고, 역사를 이해하고, 진짜 베트남의 삶을 경험하며, 길 위에서 잊지 못할 추억을 만드는 것입니다.",
              )}
            </p>
          </div>
        </div>
      </section>

      {/* ---------- what makes us different ---------- */}
      <section className="gd-sec is-paper">
        <div className="gd-wrap">
          <div className="sv-head">
            <p className="gd-kicker">{t("What makes us different?", "Điều gì làm nên khác biệt?", "무엇이 다른가요?")}</p>
            <h2 className="gd-title">
              {t("Professional tourism knowledge", "Kiến thức du lịch chuyên nghiệp", "전문적인 관광 지식이")} <em>{t("makes all the difference", "tạo nên khác biệt", "모든 차이를 만듭니다")}</em>
            </h2>
            <p className="gd-lead">
              {t(
                "Unlike conventional transportation services, our team is not simply made up of experienced drivers. We are tourism professionals with practical experience, professional knowledge and internationally recognized tour guide qualifications.",
                "Khác với dịch vụ vận chuyển thông thường, đội ngũ của chúng tôi không chỉ là những tài xế giàu kinh nghiệm. Chúng tôi là những người làm du lịch chuyên nghiệp, có kinh nghiệm thực tế, kiến thức chuyên môn và chứng chỉ hướng dẫn viên được công nhận quốc tế.",
                "일반 운송 서비스와 달리 우리 팀은 단순히 경험 많은 기사들로 이루어져 있지 않습니다. 실무 경험과 전문 지식, 국제적으로 인정받는 가이드 자격을 갖춘 관광 전문가들입니다.",
              )}
            </p>
          </div>

          <div className="tm-cert">
            <span className="tm-cert-ico">
              <Icon name="shield" />
            </span>
            <p>
              {t(
                "Our team members hold professional tour guide qualifications, including International Tour Guide Cards issued by Vietnam's tourism authorities.",
                "Các thành viên trong đội có chứng chỉ hướng dẫn viên chuyên nghiệp, bao gồm Thẻ Hướng dẫn viên du lịch Quốc tế do cơ quan quản lý du lịch Việt Nam cấp.",
                "팀원들은 베트남 관광 당국이 발급한 국제 관광 가이드 자격증을 포함한 전문 가이드 자격을 보유하고 있습니다.",
              )}
            </p>
          </div>

          <p className="tm-sub">{t("This means we can offer something beyond ordinary transportation:", "Vì vậy, chúng tôi mang đến nhiều hơn một dịch vụ đưa đón thông thường:", "그래서 우리는 평범한 이동 그 이상을 제공합니다:")}</p>
          <ul className="tm-features">
            {features.map(([icon, title, body], i) => (
              <li key={title}>
                <span className="sv-promise-ico">
                  <Icon name={icon} />
                </span>
                <small>0{i + 1}</small>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- built on experience ---------- */}
      <section className="gd-sec">
        <div className="gd-wrap tm-split">
          <div>
            <p className="gd-kicker">{t("Our team", "Đội ngũ", "우리 팀")}</p>
            <h2 className="gd-title">
              {t("Built on experience,", "Xây dựng trên kinh nghiệm,", "경험, 전문성, 그리고")} <em>{t("professionalism and trust", "sự chuyên nghiệp và niềm tin", "신뢰 위에 세운 팀")}</em>
            </h2>
          </div>
          <div className="tm-prose">
            <p>
              {t(
                "Our team was formed by tourism professionals who have worked together and shared their knowledge, experience and passion for many years.",
                "Đội ngũ được hình thành từ những người làm du lịch chuyên nghiệp đã cùng làm việc, chia sẻ kiến thức, kinh nghiệm và đam mê trong nhiều năm.",
                "우리 팀은 오랜 기간 함께 일하며 지식과 경험, 열정을 나눠 온 관광 전문가들로 구성되었습니다.",
              )}
            </p>
            <p>
              {t(
                "We understand the expectations of international travelers and the importance of professional service, reliability, safety and genuine hospitality.",
                "Chúng tôi hiểu kỳ vọng của du khách quốc tế và tầm quan trọng của dịch vụ chuyên nghiệp, sự tin cậy, an toàn và lòng hiếu khách chân thành.",
                "해외 여행자의 기대와 전문적인 서비스, 신뢰성, 안전, 진심 어린 환대의 중요성을 잘 알고 있습니다.",
              )}
            </p>
            <p>
              {t(
                "We are proud of our professional backgrounds, our qualifications and the experience we have gained over the years in the tourism industry.",
                "Chúng tôi tự hào về nền tảng chuyên môn, bằng cấp và kinh nghiệm tích lũy qua nhiều năm trong ngành du lịch.",
                "우리는 전문적인 배경과 자격, 그리고 관광업계에서 오랜 세월 쌓아 온 경험에 자부심을 느낍니다.",
              )}
            </p>
            <blockquote className="tm-mission">
              <small>{t("Our mission", "Sứ mệnh", "우리의 사명")}</small>
              {t(
                "To bring professional tourism services closer to every traveler visiting Da Nang, Hoi An, Hue and the beautiful destinations of Central Vietnam.",
                "Đưa dịch vụ du lịch chuyên nghiệp đến gần hơn với mọi du khách khi đến Đà Nẵng, Hội An, Huế và những điểm đến tuyệt đẹp của miền Trung Việt Nam.",
                "다낭, 호이안, 후에와 중부 베트남의 아름다운 여행지를 찾는 모든 여행자에게 전문 관광 서비스를 더 가까이 전하는 것.",
              )}
            </blockquote>
          </div>
        </div>
      </section>

      {/* ---------- value, not price ---------- */}
      <section className="gd-sec is-navy tm-value">
        <div className="gd-wrap tm-split">
          <div>
            <p className="gd-kicker is-light">{t("Real value", "Giá trị thật", "진짜 가치")}</p>
            <h2 className="gd-title is-light">
              {t("We don't compete on price.", "Chúng tôi không cạnh tranh bằng giá.", "가격으로 경쟁하지 않습니다.")} <em>{t("We deliver real value.", "Chúng tôi mang đến giá trị thật.", "진짜 가치를 드립니다.")}</em>
            </h2>
          </div>
          <div className="tm-prose is-light">
            <p>
              {t(
                "We know there are many transportation and tour services in Central Vietnam. But choosing the right travel partner is about much more than finding the cheapest price. When you travel with us, you receive more than a vehicle and a driver:",
                "Chúng tôi biết miền Trung có rất nhiều dịch vụ xe và tour. Nhưng chọn đúng người đồng hành không chỉ là tìm mức giá rẻ nhất. Khi đi cùng chúng tôi, bạn nhận được nhiều hơn một chiếc xe và một tài xế:",
                "중부 베트남에는 많은 차량·투어 서비스가 있습니다. 하지만 좋은 여행 파트너를 고르는 일은 가장 싼 가격을 찾는 것 이상입니다. 우리와 함께하면 차량과 기사 그 이상을 얻습니다:",
              )}
            </p>
            <ul className="tm-ticks">
              {value.map((v) => (
                <li key={v}>
                  <Icon name="check" /> {v}
                </li>
              ))}
            </ul>
            <p>
              {t(
                "From taking beautiful photographs and capturing special moments to recommending authentic local food and adjusting your itinerary to your interests, we always aim to make your journey special — whether you travel as a couple, with family, with friends or in a private group.",
                "Từ chụp những bức ảnh đẹp, lưu lại khoảnh khắc đặc biệt, đến gợi ý món ăn địa phương chính gốc và điều chỉnh lịch trình theo sở thích, chúng tôi luôn muốn chuyến đi của bạn thật đặc biệt — dù bạn đi cặp đôi, cùng gia đình, bạn bè hay theo nhóm riêng.",
                "멋진 사진과 특별한 순간을 남기는 일부터 진짜 현지 음식 추천, 관심사에 맞춘 일정 조정까지, 커플·가족·친구·프라이빗 그룹 어떤 여행이든 특별하게 만들고자 합니다.",
              )}
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Mr. Lam ---------- */}
      <section className="gd-sec is-paper">
        <div className="gd-wrap tm-lam">
          <figure className="tm-lam-photo">
            <Image
              src="/images/team/mr-lam-portrait.webp"
              alt={t("Mr. Lam Liam, your local travel partner", "Anh Lâm (Lam Liam), người đồng hành địa phương", "현지 여행 파트너 람 리암")}
              fill
              sizes="(max-width: 860px) 80vw, 400px"
            />
          </figure>
          <div>
            <p className="gd-kicker">{t("Meet your local travel partner", "Người đồng hành địa phương của bạn", "현지 여행 파트너를 소개합니다")}</p>
            <h2 className="gd-title">
              {t("Mr. Lam", "Anh Lâm", "람 기사님")} <em>Liam</em>
            </h2>
            <p className="tm-role">{t("Representative & tour sales coordinator", "Đại diện & điều phối kinh doanh tour", "대표 및 투어 세일즈 코디네이터")}</p>
            <div className="tm-prose">
              <p>
                {t(
                  "My name is Lam Liam, and I am the representative and tour sales coordinator of our professional driver-guide team. With extensive experience in the tourism industry, I understand what international travelers expect when visiting Vietnam.",
                  "Tôi là Lâm (Lam Liam), đại diện và điều phối kinh doanh tour của đội ngũ tài xế kiêm hướng dẫn viên chuyên nghiệp. Với nhiều năm kinh nghiệm trong ngành du lịch, tôi hiểu du khách quốc tế mong đợi điều gì khi đến Việt Nam.",
                  "저는 전문 드라이버 가이드 팀의 대표이자 투어 세일즈 코디네이터 람 리암입니다. 관광업계의 풍부한 경험으로 해외 여행자가 베트남에서 기대하는 것을 잘 알고 있습니다.",
                )}
              </p>
              <p>
                {t(
                  "My role is to connect you with the right professional driver-guide, help design your itinerary, coordinate your travel arrangements and make sure your journey runs smoothly from beginning to end.",
                  "Công việc của tôi là kết nối bạn với tài xế kiêm hướng dẫn viên phù hợp, cùng bạn thiết kế lịch trình, điều phối mọi sắp xếp và đảm bảo chuyến đi suôn sẻ từ đầu đến cuối.",
                  "알맞은 드라이버 가이드를 연결해 드리고, 일정을 함께 설계하고, 여행 준비를 조율해 처음부터 끝까지 순조로운 여행이 되도록 돕는 것이 제 역할입니다.",
                )}
              </p>
              <p>
                {t(
                  "I personally value honesty, professionalism and long-term relationships with our guests.",
                  "Tôi luôn đề cao sự trung thực, chuyên nghiệp và mối quan hệ lâu dài với khách hàng.",
                  "저는 정직함과 전문성, 그리고 고객과의 오랜 관계를 소중히 여깁니다.",
                )}
              </p>
            </div>
            <blockquote className="tm-quote">
              {t(
                "Your trust is our responsibility, and your satisfaction is our greatest motivation.",
                "Niềm tin của bạn là trách nhiệm của chúng tôi, sự hài lòng của bạn là động lực lớn nhất.",
                "여러분의 신뢰는 우리의 책임이며, 여러분의 만족은 우리의 가장 큰 원동력입니다.",
              )}
              <span className="ab-sign">Lâm</span>
            </blockquote>
            <ul className="tm-contact">
              <li>
                <a href={links.whatsapp} target="_blank" rel="noopener">
                  <Icon name="chat" />
                  <span>
                    <small>WhatsApp / Zalo</small>
                    {settings.phone}
                  </span>
                </a>
              </li>
              <li>
                <a href={`mailto:${EMAIL}`}>
                  <Icon name="mail" />
                  <span>
                    <small>Email</small>
                    {EMAIL}
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- closing ---------- */}
      <section className="gd-sec tm-close">
        <div className="gd-wrap">
          <p className="gd-kicker">{t("Central Vietnam", "Miền Trung", "중부 베트남")}</p>
          <h2 className="gd-title">
            {t("Discover Central Vietnam with people", "Khám phá miền Trung cùng những người", "중부 베트남을 진짜로 아는 사람들과")} <em>{t("who truly know it", "thật sự hiểu nơi này", "함께 발견하세요")}</em>
          </h2>
          <p className="gd-lead">
            {t(
              "From the breathtaking Golden Bridge at Ba Na Hills to the charming lantern streets of Hoi An, from the spectacular Hai Van Pass to the historical treasures of Hue, let our experienced team take you beyond the ordinary tourist experience.",
              "Từ Cầu Vàng ngoạn mục trên Bà Nà, những con phố đèn lồng duyên dáng ở Hội An, đến đèo Hải Vân hùng vĩ và kho báu lịch sử của Huế — hãy để đội ngũ giàu kinh nghiệm của chúng tôi đưa bạn vượt xa một chuyến tham quan thông thường.",
              "바나힐의 숨막히는 골든브릿지부터 호이안의 매력적인 등불 거리, 장엄한 하이번 고개와 후에의 역사적 보물까지, 경험 많은 우리 팀과 평범한 관광을 넘어서는 여행을 떠나세요.",
            )}
          </p>
          <p className="tm-motto">
            {t("Travel with professionals.", "Đi cùng người chuyên nghiệp.", "전문가와 함께 여행하고,")} <span>{t("Discover with confidence.", "Khám phá đầy tự tin.", "자신 있게 발견하고,")}</span>{" "}
            {t("Experience Vietnam with local experts.", "Trải nghiệm Việt Nam cùng chuyên gia bản địa.", "현지 전문가와 베트남을 경험하세요.")}
          </p>
          <p className="tm-sign">
            <b>Da Nang Private Driver-Guide</b>
            <small>{t("Professional people. Genuine experiences. Unforgettable memories.", "Con người chuyên nghiệp. Trải nghiệm chân thật. Kỷ niệm khó quên.", "전문적인 사람들. 진짜 경험. 잊지 못할 추억.")}</small>
          </p>
        </div>
      </section>

      <GdCta locale={locale} settings={settings} image="places/hoi-an.jpg" />
    </div>
  );
}
