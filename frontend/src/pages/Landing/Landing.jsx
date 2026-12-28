import { FiArrowLeft, FiArrowUp, FiLogIn, FiUserPlus, FiHeadphones, FiCalendar, FiMenu, FiX,
  FiEdit3, FiMessageCircle, FiClipboard, FiTrendingUp, FiInstagram, FiYoutube, FiSend } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useState, useEffect } from "react";
import Workshops from "./Workshops";
import Podcasts from "./Podcasts";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import styles from "./Landing.module.css";

import { getLandingData } from "../../services/landing.service";

import logo from "../../../public/images/logo/logo2.png";

import individual_therapy from "../../../public/images/avatar/Individual_Therapy.png";
import couple_therapy from "../../../public/images/avatar/Couple_Therapy.png";
import teenage_therapy from "../../../public/images/avatar/Teenage_Therapy.png";

const steps = [
  [FiEdit3, "ارزیابی اولیه", "در فرم اولیه از دغدغه‌ها و انتظارتان از مشاوره می‌گویید."],
  [FiMessageCircle, "جلسات مشاوره", "با روان‌شناس دربارهٔ هدف‌ها و مسیر درمان تصمیم می‌گیرید."],
  [FiClipboard, "پرسشنامه", "در صورت نیاز، نتیجهٔ پرسشنامه را با روان‌شناس مرور می‌کنید."],
  [FiTrendingUp, "پیگیری و تداوم", "بین جلسات تمرین می‌کنید و تغییرات را با هم می‌سنجید."],
];

const networks = [
  ["instagram", "اینستاگرام", FiInstagram],
  ["telegram", "تلگرام", FiSend],
  ["whatsapp", "واتس‌اپ", FaWhatsapp],
  ["youtube", "یوتیوب", FiYoutube],
];

function Landing({ account, page = "home" }) {
  const home = page === "home";
  const dashboard = account?.limited ? "/professional" : account?.role === "PATIENT" ? "/patient-dashboard" : "/doctor-dashboard";
  const isWorkshopPage = page === "workshops";
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const updateHeader = () => setCompact(window.scrollY > 36);
    updateHeader();
    window.addEventListener("scroll", updateHeader, {passive:true});
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  const [menu, setMenu] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestAttempt, setRequestAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchLandingData = async () => {
      try {
        const landingData = await getLandingData();

        if (isMounted) {
          setData(landingData);
        }
      } catch {
        if (isMounted) {
          setData(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchLandingData();

    return () => {
      isMounted = false;
    };
  }, [requestAttempt]);

  useEffect(() => {
    if (loading) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [loading]);

  if (loading) {
    return (
      <div className={styles.loading} role="status" lang="fa" dir="rtl">
        در حال بارگذاری...
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.loading} lang="fa" dir="rtl">
        <div>
          <p role="alert">دریافت اطلاعات با مشکل مواجه شد.</p>
          <button
            type="button"
            className={styles.tabBtn}
            onClick={() => {
              setLoading(true);
              setRequestAttempt((attempt) => attempt + 1);
            }}
          >
            تلاش دوباره
          </button>
        </div>
      </div>
    );
  }

  const { workshops, socialMedia } = data;
  const socialLinks = networks.filter(([key]) => socialMedia[key]);

  const doctors = Array.isArray(data.doctors) ? data.doctors : [];
  const clinics = Array.isArray(data.clinics) ? data.clinics : [];
  return (
    <div className={styles.landing}>
      {/* ======== HEADER ======== */}
      <div className={styles.headerSlot}>
      <header className={styles.header} data-compact={compact}>
        <div className={styles.container}>
          <Link to="/" className={styles.logo} onClick={() => window.scrollTo(0,0)}>
            <img src={logo} alt="روان‌کوک" className={styles.logoImage} />
          </Link>
          <nav id="site-menu" className={styles.nav} data-open={menu} onClick={() => setMenu(false)}>
            <a aria-current={home ? "page" : undefined} href="/">خانه</a>
            <a href="/#howItWorks">مسیر درمان</a>
            <a href="/#theapyArea">خدمات</a>
            <Link aria-current={isWorkshopPage ? "page" : undefined} to="/workshops"><FiCalendar aria-hidden="true" /> کارگاه‌ها</Link>
            <Link aria-current={page === "podcasts" ? "page" : undefined} to="/podcasts"><FiHeadphones aria-hidden="true" /> پادکست‌ها</Link>
          </nav>
          <div className={styles.auth}>
            {account ? <Link to={dashboard} className={styles.btnlogin}>پنل کاربری</Link> : <>
            <Link to="/login" className={styles.btnlogin}>
              <FiLogIn aria-hidden="true" /> ورود
            </Link>
            <Link to="/signup" className={styles.btnlogin}>
              <FiUserPlus aria-hidden="true" /> ثبت‌نام
            </Link>
            </>}
          </div>
          <button className={styles.menuToggle} aria-label="فهرست" aria-expanded={menu} aria-controls="site-menu"
            onClick={() => setMenu(!menu)} onKeyDown={e => { if (e.key === "Escape") setMenu(false); }}>{menu ? <FiX /> : <FiMenu />}</button>
        </div>
      </header>
      </div>
      {data.announcements?.map(item=><p className={styles.announcement} key={item.id}>{item.message}</p>)}

      {/* ======== HERO ======== */}
      {home && <>
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>کلینیک آنلاین روان‌کوک</p>
            <h1>فضایی برای شنیده شدن</h1>
            <p className={styles.intro}>مشاوره و روان‌درمانی آنلاین، متناسب با نیاز شما</p>
            <p>برای شروع، لازم نیست همه‌چیز را از قبل بدانید. می‌توانید از همان موضوعی بگویید که این روزها ذهنتان را مشغول کرده است.</p>
            <div className={styles.heroButtons}>
              <Link to={account ? dashboard : "/signup"} className={styles.primary}>
                {account?"ورود به پنل":"شروع مشاوره"} <FiArrowLeft/>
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

      {/* ======== HOW IT WORKS - مراحل درمان ======== */}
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

        </div>
      </section>

      {/* ======== THERAPY AREAS - حوزه‌های تخصصی ======== */}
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
            {/* ===== درمان فردی ===== */}
            <div className={styles.areaCard}>
              <div className={styles.cardGlow}></div>
              <div className={styles.areaCardHeader}>
                <div className={styles.areaIconWrapper}>
                  <div className={styles.areaIcon}>
                    <img
                      src={individual_therapy}
                      alt="درمان فردی"
                      className={styles.areaIconImage}
                    />
                  </div>
                  <div className={styles.iconRing}></div>
                </div>
                <h3>درمان فردی</h3>
              </div>

              <div className={styles.areaContent}>
                <p>
                  جلسات اختصاصی و عمیق برای کشف ریشه‌های چالش‌های زندگی، شکوفایی
                  استعدادها و دستیابی به آرامش درونی.
                </p>
                <div className={styles.areaTags}>
                  {/* <span>🌱 اضطراب</span>
                  <span>💭 افسردگی</span>
                  <span>🌀 استرس</span>
                  <span>✨ اعتماد به نفس</span> */}
                  <span>اضطراب</span>
                  <span>افسردگی</span>
                  <span>استرس</span>
                  <span>اعتماد به نفس</span>
                </div>
              </div>
            </div>

            {/* ===== زوج درمانی ===== */}
            <div className={styles.areaCard}>
              <div className={styles.cardGlow}></div>
              <div className={styles.areaCardHeader}>
                <div className={styles.areaIconWrapper}>
                  <div className={styles.areaIcon}>
                    <img
                      src={couple_therapy}
                      alt="زوج درمان"
                      className={styles.areaIconImage}
                    />
                  </div>
                  <div className={styles.iconRing}></div>
                </div>
                <h3>زوج درمانی</h3>
              </div>

              <div className={styles.areaContent}>
                <p>
                  بازسازی اعتماد، بهبود ارتباط و افزایش صمیمیت برای ساختن
                  رابطه‌ای مستحکم‌تر و پایدارتر در کنار هم.
                </p>
                <div className={styles.areaTags}>
                  {/* <span>💬 ارتباط مؤثر</span>
                  <span>🤝 حل تعارض</span>
                  <span>❤️ صمیمیت</span>
                  <span>🔐 اعتماد</span> */}
                  <span>ارتباط مؤثر</span>
                  <span>حل تعارض</span>
                  <span>صمیمیت</span>
                  <span>اعتماد</span>
                </div>
              </div>
            </div>

            {/* ===== درمان نوجوان ===== */}
            <div className={styles.areaCard}>
              <div className={styles.cardGlow}></div>
              <div className={styles.areaCardHeader}>
                <div className={styles.areaIconWrapper}>
                  <div className={styles.areaIcon}>
                    <img
                      src={teenage_therapy}
                      alt="درمان نوجوان"
                      className={styles.areaIconImage}
                    />
                  </div>
                  <div className={styles.iconRing}></div>
                </div>
                <h3>درمان نوجوانان</h3>
              </div>

              <div className={styles.areaContent}>
                <p>
                  همراهی تخصصی در مسیر رشد نوجوانان، مدیریت چالش‌های دوران حساس
                  بلوغ و کشف هویت واقعی‌شان.
                </p>
                <div className={styles.areaTags}>
                  <span>اعتماد به نفس</span>
                  <span>مشکلات تحصیلی</span>
                  <span>هویت‌یابی</span>
                </div>
              </div>
            </div>
          </div>

          {/* ===== چرا تراپی؟ ===== */}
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
              <Link to={account ? dashboard : "/signup"}>{account ? "ورود به پنل" : "شروع مشاوره"} <FiArrowLeft /></Link>
            </div>
          </div>
        </div>
      </section>

      {doctors.length > 0 && (
        <section className={styles.workshops} id="doctors">
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>روان‌شناسان کلینیک</h2>
            </div>
            <div className={styles.workshopGrid}>
              {doctors.filter((doctor) => typeof doctor?.fullName === "string").map((doctor) => (
                <article key={doctor.id} className={styles.workshopCard}>
                  <div className={styles.workshopContent}>
                    <h3>{doctor.fullName}</h3>
                    <p>{typeof doctor.specialty === "string" ? doctor.specialty : ""}</p>
                    {typeof doctor.bio === "string" && <p>{doctor.bio}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ======== WORKSHOPS ======== */}
      </>}
      {page !== "podcasts" && <Workshops items={workshops} home={home} account={account} phone={socialMedia.phone} />}
      {!isWorkshopPage && <Podcasts items={data.podcasts} home={home} />}

      {home && clinics.length > 0 && (
        <section className={styles.workshops} id="clinics">
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>کلینیک‌ها</h2>
            </div>
            <div className={styles.workshopGrid}>
              {clinics.filter((clinic) => typeof clinic?.name === "string").map((clinic) => (
                <article key={clinic.id} className={styles.workshopCard}>
                  <div className={styles.workshopContent}>
                    <h3>{clinic.name}</h3>
                    <p>{typeof clinic.address === "string" ? clinic.address : ""}</p>
                    {typeof clinic.phone === "string" && <p>{clinic.phone}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerMiddle}>
            <div className={styles.footerSocial}>
              <Link to="/" aria-label="خانهٔ روان‌کوک"><img src={logo} alt="روان‌کوک" /></Link>
              <p>کلینیک آنلاین روان‌شناسی</p>
              <span>فضایی برای شنیده شدن و شناخت بهتر خود</span>
              {socialLinks.length > 0 && <div className={styles.socialLinks}>
                {socialLinks.map(([key, label, Icon]) => (
                  <a key={key} href={socialMedia[key]} className={styles.socialLink}>
                    <Icon aria-hidden="true" /> {label}
                  </a>
                ))}
              </div>}
            </div>
            <div className={styles.footerLinks}>
              <div className={styles.linkGroup}>
                <h4>دسترسی سریع</h4>
                <a href="/">خانه</a>
                <a href="/#howItWorks">مسیر درمان</a>
                <a href="/#theapyArea">خدمات تخصصی</a>
              </div>
              <div className={styles.linkGroup}>
                <h4>یادگیری</h4>
                <Link to="/workshops">کارگاه‌ها</Link>
                <Link to="/podcasts">پادکست‌ها</Link>
                {doctors.length > 0 && <a href="/#doctors">روان‌شناسان</a>}
              </div>
              <div className={styles.linkGroup}>
                <h4>حساب کاربری</h4>
                {account ? <Link to={dashboard}>پنل کاربری</Link> : <>
                  <Link to="/login">ورود</Link><Link to="/signup">ثبت‌نام</Link>
                  {import.meta.env.VITE_DEMO !== "true" && <Link to="/professional">همکاری با روان‌کوک</Link>}
                </>}
              </div>
              {(socialMedia.phone || socialMedia.email || clinics.length > 0) && <div className={styles.linkGroup}>
                <h4>ارتباط</h4>
                {socialMedia.phone && <a href={"tel:" + socialMedia.phone}>تماس با ما</a>}
                {socialMedia.email && <a href={"mailto:" + socialMedia.email}>ایمیل</a>}
                {clinics.length > 0 && <a href="/#clinics">کلینیک‌ها</a>}
              </div>}
            </div>
            <div className={styles.footerArt} aria-hidden="true" />
          </div>
        </div>
        <div className={styles.footerBottom}>
          <div className={styles.container}>
            <div className={styles.bottomContent}>
              <p>
                © {new Date().toLocaleDateString("fa-IR", { year: "numeric" })} روان‌کوک. تمامی حقوق محفوظ است.
              </p>
              <button onClick={() => window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"})}>
                بازگشت به بالا <FiArrowUp />
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

Landing.propTypes = { page: PropTypes.oneOf(["home", "workshops", "podcasts"]), account: PropTypes.shape({ limited:PropTypes.bool, role: PropTypes.string, userId: PropTypes.number }) };
export default Landing;
