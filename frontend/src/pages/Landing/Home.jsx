import { useState, useRef } from "react";
import PropTypes from "prop-types";
import { FiArrowLeft, FiUsers, FiChevronDown, FiEdit3, FiMessageCircle, FiClipboard, FiTrendingUp } from "react-icons/fi";
import Link from "./DesignLink";
import Doctors from "./Doctors";
import PageArtwork from "./PageArtwork";
import OriginalIntro from "./OriginalIntro";
import { dashboardPath } from "./content";
import { useDesign } from "./design";
import styles from "./Landing.module.css";

const specialties = [
  {
    title: "درمان فردی",
    symbol: "M19 36v-6C5 30 5 8 21 6c9-1 14 5 14 12l4 7h-5v7h-8v4M17 23v-6m5 7V12m5 8v-4",
    description: "در گفت‌وگوی دونفره با روان‌شناس، از احساسات و تجربه‌هایتان می‌گویید و راه‌های کنار آمدن با چالش‌های روزمره را بررسی می‌کنید.",
    tags: ["اضطراب", "افسردگی", "استرس", "اعتماد به نفس"],
  },
  {
    title: "زوج‌درمانی",
    symbol: "M22 36S5 26 5 15C5 5 17 4 22 13C28 4 39 5 39 15C39 26 22 36 22 36ZM12 19h5l3-4 4 10 3-6h5",
    description: "با کمک روان‌شناس، الگوهای تکراری اختلاف را می‌شناسید و تمرین می‌کنید که نیازهای همدیگر را بشنوید.",
    tags: ["ارتباط مؤثر", "حل تعارض", "صمیمیت", "اعتماد"],
  },
  {
    title: "درمان نوجوانان",
    symbol: "M10 23a12 12 0 0 1 24 0v7q0 6-7 6h-4M10 21h5v11h-4q-4 0-4-5t3-6m24 0h-5v11h4q4 0 4-5t-3-6M18 7l4-3 4 3",
    description: "همراهی نوجوانان در مسیر شناخت هویت، گفت‌وگو دربارهٔ تغییرات دوران بلوغ و کنار آمدن با فشارهای تحصیلی.",
    tags: ["اعتماد به نفس", "مشکلات تحصیلی", "هویت‌یابی"],
  },
  {
    title: "مشاوره خانواده",
    symbol: "M5 20L22 6l17 14M10 18v18h24V18M22 30q-10-6-5-10q3-2 5 1q3-3 6 0q3 4-6 9Z",
    description: "فرصتی برای شنیدن حرف‌های یکدیگر، شناخت الگوهای تکراری اختلاف و توافق دربارهٔ مرزها و مسئولیت‌ها در خانواده.",
    tags: ["گفت‌وگو", "مرزبندی", "روابط خانوادگی"],
  },
  {
    title: "روان‌شناسی کودک",
    symbol: "M10 19q-6-1-5 5q0 4 5 4c4 13 20 13 24 0q5 0 5-4q0-6-5-5c-2-12-22-12-24 0M22 9c-9-9 13-7 4 4M17 22v1m10-1v1m-9 5q4 5 8 0",
    description: "شناخت دنیای کودک از راه بازی و گفت‌وگو و همراهی والدین برای درک احساسات و نیازهای پشت رفتارهای او.",
    tags: ["بازی", "تنظیم هیجان", "فرزندپروری"],
  },
  {
    title: "مدیریت اضطراب",
    symbol: "M22 32Q8 21 22 5q14 16 0 27ZM15 19Q9 15 4 16q2 18 18 18q16 0 18-18q-6-1-11 3M11 37q11 4 22 0",
    description: "شناخت موقعیت‌هایی که نگرانی را بیشتر می‌کنند و تمرین راه‌هایی برای مواجهه با افکار مضطرب‌کننده در زندگی روزمره.",
    tags: ["نگرانی", "تنش", "آرام‌سازی"],
  },
];

const steps = [
  [FiEdit3, "ارزیابی اولیه", "اگر مایل باشید، در فرم اولیه از دغدغه‌ها و انتظارتان از مشاوره می‌گویید."],
  [FiMessageCircle, "جلسات مشاوره", "با روان‌شناس از تجربه‌هایتان حرف می‌زنید و با هم هدف جلسات را مشخص می‌کنید."],
  [FiClipboard, "پرسشنامه", "اگر به ارزیابی بیشتری نیاز باشد، پرسشنامه را تکمیل می‌کنید و نتیجه را با هم مرور می‌کنید."],
  [FiTrendingUp, "پیگیری و تداوم", "تمرین‌ها را در زندگی روزمره امتحان می‌کنید و در جلسهٔ بعد از نتیجه می‌گویید."],
];

function Sprig() {
  return (
    <svg viewBox="0 0 42 32" fill="currentColor" aria-hidden="true">
      <path d="M2 28Q24 26 38 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M12 26Q3 19 7 11Q16 16 12 26M21 22Q15 11 22 4Q27 14 21 22M28 17Q30 5 41 3Q40 12 28 17M15 25Q25 23 32 30Q20 33 15 25M25 19Q35 13 41 19Q33 24 25 19"/>
    </svg>
  );
}

export default function Home({ account, doctors }) {
  const version = useDesign();
  const illustrated = version === "02";
  const dashboard = dashboardPath(account);
  const [area, setArea] = useState(null);
  const areaSection = useRef(null);
  const selectedButton = useRef(null);

  function chooseArea(item, button) {
    selectedButton.current = button;
    setArea(item === area ? null : item);
    areaSection.current.scrollIntoView({block: "start"});
  }

  function clearArea() {
    setArea(null);
    selectedButton.current?.focus();
  }

  if (version === "01") return <>
    <OriginalIntro account={account}>
      <Doctors items={doctors} home />
    </OriginalIntro>
  </>;

  return (
    <>
      <section className={styles.hero} aria-labelledby="welcome">
        <div className={styles.container}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>{illustrated && <Sprig />}کلینیک آنلاین روان‌کوک</p>
            <h1 id="welcome">فضایی برای{" "}
              <span>شنیده شدن
                <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                  <path fill="currentColor" d="M1 17C64 -1 191 -6 290 9Q308 14 290 15C180 7 99 6 1 19Z"/>
                </svg>
              </span>
            </h1>
            <p className={styles.intro}>{illustrated
              ? "از هر چه این روزها ذهنتان را مشغول کرده بگویید. در روان‌کوک، آنلاین با روان‌شناس دلخواهتان گفت‌وگو کنید."
              : "با روان‌شناس دلخواهتان آنلاین گفت‌وگو کنید. می‌توانید از همان چیزی شروع کنید که این روزها ذهنتان را مشغول کرده."}</p>
            <div className={styles.heroButtons}>
              <Link to={account ? dashboard : "/signup"} className={styles.primary}>
                {account ? "ورود به پنل" : "شروع مشاوره"} <FiArrowLeft aria-hidden="true" />
              </Link>
              <Link to="/doctors"><FiUsers aria-hidden="true" /> روان‌شناسان</Link>
            </div>
          </div>
          {!illustrated && <div className={styles.mascot}><PageArtwork section="home" /></div>}
        </div>
        {illustrated && <>
          <svg className={styles.waveDivider} viewBox="0 0 1440 66" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 10 Q330 83 718 40 T1440 16 V66 H0Z" fill="currentColor"/>
          </svg>
          <a className={styles.down} href="#theapyArea" aria-label="مشاهدهٔ خدمات"><FiChevronDown /></a>
        </>}
      </section>

      <section ref={areaSection} id="theapyArea" className={styles.therapyAreas} aria-label="خدمات تخصصی روان‌کوک">
        <div className={styles.container}>
          {illustrated && <h2 className={styles.sectionTitle}><Sprig />خدمات تخصصی روان‌کوک<Sprig /></h2>}
          <div className={styles.areasGrid}>
            {specialties.map(item => (
              <button key={item.title} type="button" className={styles.areaCard}
                aria-pressed={item === area} aria-controls="doctors"
                onClick={event => chooseArea(item, event.currentTarget)}>
                {illustrated ? <span className={styles.areaArt} aria-hidden="true" /> :
                  <svg viewBox="0 0 44 44" className={styles.areaArt} aria-hidden="true">
                    <circle cx="27" cy="21" r="15" />
                    <path d={item.symbol} />
                  </svg>}
                {item.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      <Doctors items={doctors} home area={area} onClear={clearArea} />

      <section id="howItWorks" className={styles.howItWorks}>
        <div className={styles.container}>
          <div className={styles.process}>
            <h2>مسیر درمان از کجا شروع می‌شود؟</h2>
            <ol className={styles.steps}>
              {steps.map(([Icon, title, text]) => (
                <li key={title}>
                  <span><Icon aria-hidden="true" /></span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className={styles.whyTherapy}>
            <PageArtwork section="treatment" />
            <div>
              <h3>از کجا حرفم را شروع کنم؟</h3>
              <p>لازم نیست برای جلسهٔ اول حرف‌هایتان را مرتب کنید. می‌توانید از یک لحظهٔ ساده بگویید، مثلاً آخرین باری که دلتان می‌خواست چیزی بگویید و سکوت کردید.</p>
              <Link to={account ? dashboard : "/signup"}>{account ? "ورود به پنل" : "شروع مشاوره"} <FiArrowLeft /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

Home.propTypes = { account: PropTypes.object, doctors: PropTypes.array.isRequired };
