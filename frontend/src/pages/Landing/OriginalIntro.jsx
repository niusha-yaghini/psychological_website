import PropTypes from "prop-types";
import { FiArrowLeft, FiEdit3, FiMessageCircle, FiClipboard, FiTrendingUp } from "react-icons/fi";
import { Link } from "react-router-dom";
import { dashboardPath } from "./content";
import styles from "./OriginalIntro.module.css";

const specialties = [
  {
    title: "درمان فردی", image: "/images/avatar/Individual_Therapy.png",
    description: "جلسات اختصاصی و عمیق برای کشف ریشه‌های چالش‌های زندگی، شکوفایی استعدادها و دستیابی به آرامش درونی.",
    tags: ["اضطراب", "افسردگی", "استرس", "اعتماد به نفس"],
  },
  {
    title: "زوج‌درمانی", image: "/images/avatar/Couple_Therapy.png",
    description: "بازسازی اعتماد، بهبود ارتباط و افزایش صمیمیت برای ساختن رابطه‌ای مستحکم‌تر و پایدارتر در کنار هم.",
    tags: ["ارتباط مؤثر", "حل تعارض", "صمیمیت", "اعتماد"],
  },
  {
    title: "درمان نوجوانان", image: "/images/avatar/Teenage_Therapy.png",
    description: "همراهی نوجوانان در مسیر شناخت هویت، گفت‌وگو دربارهٔ تغییرات دوران بلوغ و کنار آمدن با فشارهای تحصیلی.",
    tags: ["اعتماد به نفس", "مشکلات تحصیلی", "هویت‌یابی"],
  },
  {
    title: "مشاوره خانواده", image: "/images/avatar/family.svg",
    description: "فرصتی برای شنیدن حرف‌های یکدیگر، شناخت الگوهای تکراری اختلاف و توافق دربارهٔ مرزها و مسئولیت‌ها در خانواده.",
    tags: ["گفت‌وگو", "مرزبندی", "روابط خانوادگی"],
  },
  {
    title: "روان‌شناسی کودک", image: "/images/avatar/child.svg",
    description: "شناخت دنیای کودک از راه بازی و گفت‌وگو و همراهی والدین برای درک احساسات و نیازهای پشت رفتارهای او.",
    tags: ["بازی", "تنظیم هیجان", "فرزندپروری"],
  },
  {
    title: "مدیریت اضطراب", image: "/images/avatar/calm.svg",
    description: "شناخت موقعیت‌هایی که نگرانی را بیشتر می‌کنند و تمرین راه‌هایی برای مواجهه با افکار مضطرب‌کننده در زندگی روزمره.",
    tags: ["نگرانی", "تنش", "آرام‌سازی"],
  },
];

const steps = [
  [FiEdit3, "ارزیابی اولیه", "در فرم اولیه از دغدغه‌هایتان می‌گویید و مشخص می‌کنید از مشاوره چه انتظاری دارید."],
  [FiMessageCircle, "جلسات مشاوره", "با روان‌شناس دربارهٔ آنچه تجربه می‌کنید حرف می‌زنید و برای جلسات بعد هدف می‌گذارید."],
  [FiClipboard, "پرسشنامه", "اگر به ارزیابی بیشتری نیاز باشد، پرسشنامه را تکمیل می‌کنید و نتیجه را با هم مرور می‌کنید."],
  [FiTrendingUp, "پیگیری و تداوم", "آنچه در جلسه آموخته‌اید در زندگی روزمره تمرین می‌کنید و از تجربه‌تان در جلسهٔ بعد می‌گویید."],
];

// Public home sections at the start of release-candidate (dec39dc).
export default function OriginalIntro({ account, children }) {
  const dashboard = dashboardPath(account);
  return (
    <div className={styles.landing}>
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>کلینیک آنلاین روان‌کوک</p>
            <h1>فضایی برای شنیده شدن</h1>
            <p className={styles.intro}>مشاوره و روان‌درمانی آنلاین، متناسب با نیاز شما</p>
            <p>برای شروع، لازم نیست همه‌چیز را از قبل بدانید. می‌توانید از همان موضوعی بگویید که این روزها ذهنتان را مشغول کرده است.</p>
            <div className={styles.heroButtons}>
              <Link to="/doctors" className={styles.primary}>
                انتخاب روان‌شناس <FiArrowLeft/>
              </Link>
              <a href="#howItWorks">مراحل مشاوره</a>
            </div>
          </div>
        </div>
        <div className={styles.waveDivider} aria-hidden="true">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path
              d="M0,0 C300,100 600,100 1200,0 L1200,120 L0,120 Z"
              fill="white"
            />
          </svg>
        </div>
      </section>


      {children}
      <section id="howItWorks" className={styles.howItWorks}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                مسیر <span>درمان</span>
              </h2>
              <p className={styles.sectionDescription}>
                از اولین گفت‌وگو تا پیگیری تغییرات، چه مراحلی پیش رو دارید؟
              </p>
            </div>
          </div>

          <div className={styles.stepsContainer}>
            {steps.map(([Icon, title, text], index) => (
              <div className={styles.stepWrapper} key={title}>
                <div className={styles.stepCard}>
                  <div className={styles.stepNumber}>{(index + 1).toLocaleString("fa-IR")}</div>
                  <div className={styles.stepIcon}><Icon aria-hidden="true" /></div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>


          <div className={styles.whyTherapy}>
            <div className={styles.whyTherapyContent}>
              <div>
                <h3>چرا مسیر درمان را انتخاب کنیم؟</h3>
                <p>
                  شاید برایتان پیش آمده باشد که بخواهید از ناراحتی‌تان حرف بزنید، اما هر بار سکوت کنید یا گفت‌وگو به دلخوری بکشد.
                  در جلسات درمان، همراه روان‌شناس به سراغ همین موقعیت‌ها می‌روید تا بهتر بفهمید چه احساسی دارید و چه چیزی برایتان مهم است.
                  بعد می‌توانید راه‌های تازه‌ای برای بیان خواسته‌هایتان پیدا کنید و بین جلسات، آن‌ها را در زندگی روزمره تمرین کنید.
                </p>
              </div>
              <Link to={account ? dashboard : "/doctors"}>{account ? "ورود به پنل" : "دیدن روان‌شناسان"} <FiArrowLeft /></Link>
            </div>
          </div>
        </div>
      </section>


      <section id="theapyArea" className={styles.therapyAreas}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                حوزه‌های <span>تخصصی</span>
              </h2>
              <p className={styles.sectionDescription}>
                با بهره‌گیری از روش‌های علمی و تخصصی، در کنار شما هستیم.
              </p>
            </div>
          </div>

          <div className={styles.areasGrid}>
            {specialties.map(area => (
              <article className={styles.areaCard} key={area.title}>
                <div className={styles.areaCardHeader}>
                  <div className={styles.areaIconWrapper}>
                    <div className={styles.areaIcon}>
                      <img src={area.image} alt="" className={styles.areaIconImage} />
                    </div>
                    <div className={styles.iconRing} />
                  </div>
                  <h3>{area.title}</h3>
                </div>
                <div className={styles.areaContent}>
                  <strong>{["درمان فردی","مدیریت اضطراب"].includes(area.title) ? "فقط فردی · ۱۸ سال به بالا" : "معرفی حوزه · فعلاً بدون رزرو"}</strong>
                  <p>{area.description}</p>
                  <div className={styles.areaTags}>
                    {area.tags.map(tag => <span key={tag}>{tag}</span>)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

OriginalIntro.propTypes = { account: PropTypes.object, children: PropTypes.node };
