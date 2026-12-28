import { FiArrowLeft, FiArrowRight, FiHeadphones, FiCalendar } from "react-icons/fi";
import { useState, useEffect, useRef } from "react";
import { protectedRequest } from "../../services/auth.service";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import styles from "./Landing.module.css";

import { getLandingData } from "../../services/landing.service";

import logo from "../../../public/images/logo/logo2.png";

import individual_therapy from "../../../public/images/avatar/Individual_Therapy.png";
import couple_therapy from "../../../public/images/avatar/Couple_Therapy.png";
import teenage_therapy from "../../../public/images/avatar/Teenage_Therapy.png";

const formatPersianDate = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "UTC", year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

function Landing({ account, page = "home" }) {
  const home = page === "home";
  const isWorkshopPage = page === "workshops";
  const rail = useRef(null);
  const [query, setQuery] = useState("");
  const matches = item => item.title.includes(query.trim());
  function move(direction) {
    const row = rail.current;
    const step = row.children[0].offsetWidth + parseFloat(getComputedStyle(row).gap);
    row.scrollBy({ left: direction * step, behavior: "smooth" });
  }
  const [menu, setMenu] = useState(false);
  const [registrations, setRegistrations] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const patientId = account?.role === "PATIENT" ? account.userId : null;
  useEffect(() => {
    let live = true;
    if (patientId) protectedRequest(patientId, "workshops").then(({ data }) => {
      if (live) setRegistrations(data);
    }).catch(() => { if (live) setNotice("دریافت ثبت‌نام‌های شما انجام نشد. صفحه را دوباره بارگذاری کنید."); });
    return () => { live = false; };
  }, [patientId]);

  async function reserve(workshopId, register) {
    if (busy || (!register && !window.confirm("ثبت‌نام این کارگاه لغو شود؟"))) return;
    setBusy(true);
    setNotice("");
    try {
      const { data } = await protectedRequest(patientId, "workshops", {
        method: "POST", body: JSON.stringify({ workshopId, register }),
      });
      setRegistrations(prev => [...prev.filter(id => id !== workshopId), ...(data.enrolled ? [workshopId] : [])]);
      setData(prev => ({ ...prev, workshops: prev.workshops.map(item => item.id === workshopId
        ? { ...item, registered: data.registered } : item) }));
      setNotice(data.enrolled ? "ثبت‌نام شما انجام شد." : "ثبت‌نام شما لغو شد.");
    } catch (error) { setNotice(error.message || "تغییر ثبت‌نام انجام نشد."); }
    finally { setBusy(false); }
  }
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestAttempt, setRequestAttempt] = useState(0);

  const [activeTab, setActiveTab] = useState("upcoming");
  const [expanded, setExpanded] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    const fetchLandingData = async () => {
      try {
        const landingData = await getLandingData();

        if (isMounted) {
          setActiveTab(landingData.workshops.some(w => w.isUpcoming) ? "upcoming" : "past");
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
  const podcasts = data.podcasts.filter(matches);
  const doctors = Array.isArray(data.doctors) ? data.doctors : [];
  const clinics = Array.isArray(data.clinics) ? data.clinics : [];
  const visibleWorkshops = workshops.filter(matches).filter((workshop) =>
    activeTab === "upcoming" ? workshop.isUpcoming : !workshop.isUpcoming,
  );
  const latestPodcast = podcasts.find(p => p.isLatest) ?? podcasts[0];
  const otherPodcasts = podcasts.filter(p => p.id !== latestPodcast?.id);
  const play = podcast => {
    setPlaying(null);
    setFeedback("");
    if (!/^(?:\/(?!\/)|https:\/\/)/.test(podcast.audioUrl ?? "")) {
      setFeedback("فایل این قسمت در دسترس نیست.");
      return;
    }
    setPlaying({...podcast, playId: performance.now()});
    document.getElementById("podcasts")?.scrollIntoView();
  };
  const share = async () => {
    const url = new URL("#podcasts", window.location.href).href;
    try {
      if (navigator.share) await navigator.share({ title: latestPodcast.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setFeedback("پیوند بخش پادکست‌ها کپی شد.");
      }
    } catch (error) {
      if (error.name !== "AbortError") setFeedback("کپی پیوند امکان‌پذیر نیست.");
    }
  };

  const handleImageError = (workshopId) => {
    setImageErrors((prev) => ({ ...prev, [workshopId]: true }));
  };

  return (
    <div className={styles.landing}>
      {/* ======== HEADER ======== */}
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.logo}>
            <img src={logo} alt="لوگو" className={styles.logoImage} />
          </div>
          <nav id="site-menu" className={styles.nav} data-open={menu} onClick={() => setMenu(false)}>
            <a href="/">خانه</a>
            <a href="/#howItWorks">مسیر درمان</a>
            <a href="/#theapyArea">خدمات</a>
            <Link to="/workshops">کارگاه‌ها</Link>
            <Link to="/podcasts">پادکست‌ها</Link>
          </nav>
          <div className={styles.auth}>
            {account ? <Link to={account.limited ? "/professional" : account.role === "PATIENT" ? "/patient-dashboard" : "/doctor-dashboard"} className={styles.btnlogin}>پنل کاربری</Link> : <>
            <Link to="/login" className={styles.btnlogin}>
              ورود
            </Link>
            <Link to="/signup" className={styles.btnlogin}>
              ثبت‌نام
            </Link>
            </>}
          </div>
          <button className={styles.menuToggle} aria-label="فهرست" aria-expanded={menu} aria-controls="site-menu"
            onClick={() => setMenu(!menu)} onKeyDown={e => { if (e.key === "Escape") setMenu(false); }}>☰</button>
        </div>
      </header>
      {data.announcements?.map(item=><p className={styles.announcement} key={item.id}>{item.message}</p>)}

      {/* ======== HERO ======== */}
      {!home && (
        <div className={styles.catalog}>
          {isWorkshopPage ? <FiCalendar /> : <FiHeadphones />}
          <h1>{isWorkshopPage ? "کارگاه‌های روان‌کوک" : "پادکست‌های روان‌کوک"}</h1>
          <p>{isWorkshopPage ? "مهارت‌های تازه را در کنار هم تمرین کنیم." : "چند دقیقه برای خودت، برای شناخت بهتر احساسات و رابطه‌ها."}</p>
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            aria-label="جست‌وجو در عنوان" placeholder={isWorkshopPage ? "جست‌وجوی کارگاه…" : "جست‌وجوی قسمت…"} />
        </div>
      )}
      {home && <>
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>کلینیک آنلاین روان‌کوک</p>
            <h1>فضایی برای شنیده شدن</h1>
            <p className={styles.intro}>مشاوره و روان‌درمانی آنلاین، متناسب با نیاز شما</p>
            <p>برای شروع، لازم نیست همه‌چیز را از قبل بدانید. می‌توانید از همان موضوعی بگویید که این روزها ذهنتان را مشغول کرده است.</p>
            <div className={styles.heroButtons}>
              <Link to={account ? (account.limited?"/professional":account.role==="PATIENT"?"/patient-dashboard":"/doctor-dashboard") : "/signup"} className={styles.primary}>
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
                روان کوک چگونه به شما کمک می کند؟
              </p>
            </div>
          </div>

          <div className={styles.stepsContainer}>
            {/* ===== گام اول ===== */}
            <div className={styles.stepWrapper}>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>۱</div>
                <h3>ارزیابی اولیه</h3>
                <p>
                  تکمیل فرم‌ ارزیابی و ارائه اطلاعات اولیه درباره وضعیت خود به
                  دکتر.
                </p>
                {/* <div className={styles.stepDetail}>
                  <span>⏱️ ۳۰ دقیقه</span>
                  <span>📍 آنلاین / حضوری</span>
                </div> */}
              </div>
            </div>

            {/* ===== گام دوم ===== */}
            <div className={styles.stepWrapper}>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>۲</div>
                <h3>جلسات مشاوره</h3>
                <p>
                  {/* جلسات درمانی با توجه به نیاز شما و بر اساس طرح درمان تخصصی پیش
                  می‌رود. در صورت نیاز پرسشنامه های مخصوص شما داده شده و تحلیل می گردند. */}
                  {/* جلسات درمانی متناسب با نیاز شما و بر اساس طرح درمان تخصصی پیش
                  می‌رود. */}
                  طرح درمان تخصصی برای جلسات متناسب با نیاز شما
                </p>
                {/* <div className={styles.stepDetail}>
                  <span>⏱️ ۶۰-۹۰ دقیقه</span>
                  <span>📅 هفتگی / دو هفته‌ای</span>
                </div> */}
              </div>
            </div>

            {/* ===== گام سوم ===== */}
            <div className={styles.stepWrapper}>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>۳</div>
                <h3>پرسشنامه</h3>
                <p>
                  {/* جلسات درمانی با توجه به نیاز شما و بر اساس طرح درمان تخصصی پیش
                  می‌رود. در صورت نیاز پرسشنامه های مخصوص شما داده شده و تحلیل می گردند. */}
                  {/* در طول مسیر، با توجه به نیاز شما پرسشنامه‌های تخصصی برای بررسی دقیق‌تر شرایط داده شده و  تحلیل می گردند.   */}
                  در صورت نیاز، دادن پرسشنامه‌های تخصصی و تحلیل آنها
                </p>
                {/* <div className={styles.stepDetail}>
                  <span>⏱️ ۶۰-۹۰ دقیقه</span>
                  <span>📅 هفتگی / دو هفته‌ای</span>
                </div> */}
              </div>
            </div>

            {/* ===== گام چهارم ===== */}
            <div className={styles.stepWrapper}>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>۴</div>
                <h3>پیگیری و تداوم</h3>
                <p>برنامه‌های پیگیری و تمرینات عملی برای تثبیت تغییرات</p>
                {/* <div className={styles.stepDetail}>
                  <span>📊 ارزیابی پیشرفت</span>
                  <span>💪 تمرینات عملی</span>
                </div> */}
              </div>
            </div>
          </div>

          {/* ===== CTA ===== */}
          <div className={styles.stepsCTA}>
            <p>آماده شروع مسیر بهبودی هستید؟</p>
            <Link to="/signup" className={styles.btnPrimary}>
              شروع کنید
            </Link>
          </div>
        </div>
      </section>

      {/* ======== HOW IT WORKS - مراحل درمان ======== */}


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
              <div className={styles.whyIcon}>💚</div>
              <h3>
                چرا مسیر <span>درمان</span> را انتخاب کنیم؟
              </h3>
              <p>
                اگر دوست دارید که خودتان را بیشتر دوست داشته باشید. یا برای
                عزیزانتان فرد بهتری باشید این مسیری ست که میتوانید از آن کمک
                بگیرید. خیلی وقتها ما فکر میکنیم که میتوانیم به تنهایی از پس
                مشکلات بر بیاییم، اما وقتی داخل مشکل هستیم و مهارت های لازم را
                نداریم اینکار تقریبا غیر ممکن بنظر میره. درمان روانشناسی، سفری
                است برای کشف خود واقعی‌تان. این مسیر به شما کمک می‌کند تا از
                الگوهای تکراری و ناسالم رها شوید، مهارت‌های جدید بیاموزید و
                زندگی‌ای سرشار از آرامش، معنا و رضایت را تجربه کنید.
              </p>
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
      {page !== "podcasts" && <section id="workshops" className={styles.workshops}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              کارگاه‌های <span>تخصصی</span>
            </h2>
            <div className={styles.tabs}>
              <button
                className={`${styles.tabBtn} ${
                  activeTab === "upcoming" ? styles.active : ""
                }`}
                onClick={() => setActiveTab("upcoming")}
              >
                کارگاه‌های پیش‌رو
              </button>
              <button
                className={`${styles.tabBtn} ${
                  activeTab === "past" ? styles.active : ""
                }`}
                onClick={() => setActiveTab("past")}
              >
                کارگاه‌های گذشته
              </button>
            </div>
          </div>

          {home && <div className={styles.railTools}>
            <Link to="/workshops" className={styles.viewAll}>دیدن همه <FiArrowLeft /></Link>
            {visibleWorkshops.length > 1 && <>
              <button aria-label="کارگاه قبلی" onClick={() => move(1)}><FiArrowRight /></button>
              <button aria-label="کارگاه بعدی" onClick={() => move(-1)}><FiArrowLeft /></button>
            </>}
          </div>}
          <div ref={rail} className={home ? styles.rail : styles.workshopGrid}>
            {visibleWorkshops.length === 0 && (
              <p>کارگاهی در این بخش وجود ندارد.</p>
            )}
            {visibleWorkshops.map(
              (workshop) => (
                <div key={workshop.id} className={styles.workshopCard}>
                  <div className={styles.workshopImageWrapper}>
                    <div className={styles.workshopImage}>
                      {workshop.image && !imageErrors[workshop.id] ? (
                        <img
                          src={workshop.image}
                          alt={workshop.title}
                          className={styles.workshopImageCustom}
                          onError={() => handleImageError(workshop.id)}
                        />
                      ) : (
                        <div className={styles.imagePlaceholder}>📘</div>
                      )}
                    </div>
                    {workshop.isUpcoming && (
                      <div className={styles.workshopBadge}>
                        <span className={styles.badgeDot}></span>
                        پیش‌رو
                      </div>
                    )}
                  </div>

                  <div className={styles.workshopContent}>
                    <div className={styles.workshopHeader}>
                      <h3>{workshop.title}</h3>
                    </div>

                    <div className={styles.workshopMeta}>
                      <span>📅 {formatPersianDate(workshop.date)}</span>
                      <span className={styles.metaDivider}>•</span>
                      <span>⏰ {workshop.time || "زمان اعلام نشده"}</span>
                    </div>

                    <p className={styles.workshopDescription}>
                      {workshop.description}
                    </p>

                    <div className={styles.workshopTags}>
                      {workshop.tags.map((tag, i) => (
                        <span key={i} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </div>

                    {expanded === workshop.id && <div>
                      {Array.isArray(workshop.syllabus) && workshop.syllabus.length
                        ? <ul>{workshop.syllabus.map((topic, i) => <li key={i}>{topic}</li>)}</ul>
                        : <p>سرفصل‌ها هنوز منتشر نشده‌اند.</p>}
                      {registrations?.includes(workshop.id) ?
                        <button className={styles.btnWorkshop} disabled={busy} onClick={() => reserve(workshop.id, false)}>لغو ثبت‌نام من</button>
                        : workshop.registrationOpen ? <>
                          <p>رایگان · ظرفیت باقی‌مانده {Math.max(0, workshop.capacity - workshop.registered).toLocaleString("fa-IR")} نفر</p>
                          {!account ? <Link to="/login" state={{ workshops: true }}>ورود برای ثبت‌نام</Link>
                            : patientId ? <button disabled={!registrations || busy || workshop.registered >= workshop.capacity}
                                className={styles.btnWorkshop} onClick={() => reserve(workshop.id, true)}>ثبت‌نام رایگان</button>
                              : <p>ثبت‌نام ویژه حساب مراجع است.</p>}
                        </> : workshop.isUpcoming && <p>برای ثبت‌نام با کلینیک تماس بگیرید. {socialMedia.phone}</p>}
                      <p role="status">{notice}</p>
                    </div>}
                    <div className={styles.workshopFooter}>
                      <button className={styles.btnWorkshop} aria-expanded={expanded === workshop.id}
                        onClick={() => {setNotice(""); setExpanded(expanded === workshop.id ? null : workshop.id);}}>
                        {workshop.isUpcoming ? (
                          <>
                            <span>اطلاعات ثبت‌نام</span>
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <path
                                d="M5 12H19M19 12L12 5M19 12L12 19"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </>
                        ) : (
                          <>
                            <span>مشاهده سرفصل‌ها</span>
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <path
                                d="M5 12H19M19 12L12 5M19 12L12 19"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </>
                        )}
                      </button>
                      <div className={styles.priceSection}>
                        <span className={styles.workshopPrice}>
                          {workshop.price}
                        </span>
                        {workshop.capacity && (
                          <span className={styles.workshopCapacity}>
                            ظرفیت: {workshop.capacity} نفر
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      </section>}

      {!isWorkshopPage && <section id="podcasts" className={styles.podcasts}>
        {feedback && <p role="status">{feedback}</p>}
        {playing && <audio key={playing.playId} controls autoPlay aria-label={playing.title}
          src={playing.audioUrl} onError={() => { setPlaying(null); setFeedback("فایل این قسمت در دسترس نیست."); }} />}
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              پادکست‌های <span>روانشناسی</span>
            </h2>
          </div>

          {home && <div className={styles.podcastBelowHeader}>
            <p className={styles.podcastDescription}>
              با گوش دادن به پادکست‌های روانشناسی، گام‌های مؤثری در مسیر رشد
              فردی و سلامت روان بردارید.
            </p>

            <Link to="/podcasts" className={styles.viewAll}>
              مشاهده همه ←
            </Link>
          </div>}

          {podcasts.length === 0 && <p>{query ? "قسمتی با این عنوان پیدا نشد." : "هنوز پادکستی منتشر نشده است."}</p>}

          {latestPodcast && (
            <div className={styles.podcastFeatured}>
              {/* Podcast visual - بدون تصویر */}
              <div className={styles.podcastVisual}>
                <div className={styles.podcastVisualCircle}>
                  <div className={styles.podcastVisualInner}>
                    <svg
                      width="64"
                      height="64"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 2V22M8 5V19M4 9V15M16 5V19M20 9V15"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>

                <span className={styles.podcastVisualLabel}>PODCAST</span>

                <div className={styles.playButton}>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M8 5V19L19 12L8 5Z" fill="currentColor" />
                  </svg>
                </div>
              </div>

              <div className={styles.podcastInfo}>
                <div>
                  <div className={styles.podcastBadge}>
                    <span className={styles.badgePulse} />
                    جدیدترین قسمت
                  </div>

                  <div className={styles.podcastHeader}>
                    <h3>{latestPodcast.title}</h3>

                    <div className={styles.podcastActions}>
                      <button
                        type="button"
                        className={styles.btnPodcast}
                        onClick={() => play(latestPodcast)} aria-label="پخش پادکست"
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path d="M8 5V19L19 12L8 5Z" fill="currentColor" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className={styles.btnShare}
                        onClick={share} aria-label="اشتراک‌گذاری پادکست"
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="18"
                            cy="5"
                            r="3"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle
                            cx="6"
                            cy="12"
                            r="3"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle
                            cx="18"
                            cy="19"
                            r="3"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <path
                            d="M8.59 13.51L15.42 17.49M15.41 6.51L8.59 10.49"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className={styles.podcastMeta}>
                    <span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 9H21M7 3V5M17 3V5M6 12H8M11 12H13M16 12H18M6 16H8M11 16H13M16 16H18"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <rect
                          x="3"
                          y="6"
                          width="18"
                          height="15"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                      </svg>
                      {formatPersianDate(latestPodcast.date)}
                    </span>

                    <span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                        <path
                          d="M12 6V12L16 14"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                      {latestPodcast.duration}
                    </span>

                    <span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M20 12H4M12 4V20"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                      {latestPodcast.episodes} قسمت
                    </span>
                  </div>
                </div>

                <p className={styles.podcastDescription}>
                  {latestPodcast.description}
                </p>
              </div>
            </div>
          )}

          <div className={styles.podcastList}>
            {otherPodcasts.map((podcast, index) => (
              <div key={podcast.id} className={styles.podcastItem}>
                <div className={styles.podcastItemNumber}>
                  #{String(index + 1).padStart(2, "0")}
                </div>

                <div className={styles.podcastItemIcon}>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 3V21M8 7V17M4 10V14M16 7V17M20 10V14"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className={styles.podcastItemInfo}>
                  <h4>{podcast.title}</h4>

                  <div className={styles.podcastItemMeta}>
                    <span>{formatPersianDate(podcast.date)}</span>
                    <span className={styles.metaDot}>•</span>
                    <span>{podcast.duration}</span>
                    {podcast.episodes !== null && (
                      <>
                        <span className={styles.metaDot}>•</span>
                        <span>{podcast.episodes} قسمت</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.btnListen}
                  onClick={() => play(podcast)} aria-label={`شنیدن ${podcast.title}`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M8 5V19L19 12L8 5Z" fill="currentColor" />
                  </svg>
                  شنیدن
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>}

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
          <div className={styles.socialHeader}>
            <span className={styles.socialTitle}>ما را دنبال کنید</span>
            <p className={styles.socialDesc}>
              برای دریافت آخرین مطالب، کارگاه‌ها و پادکست‌ها
            </p>
          </div>

          {/* ===== بخش میانی فوتر: لینک‌ها ===== */}
          <div className={styles.footerMiddle}>
            <div className={styles.footerSocial}>
              <div className={styles.socialLinks}>
                <a
                  href={socialMedia.instagram}
                  className={styles.socialLink}
                  style={{ "--social-color": "#E4405F" }}
                >
                  <span className={styles.socialIcon}>📷</span>
                  اینستاگرام
                </a>
                <a
                  href={socialMedia.telegram}
                  className={styles.socialLink}
                  style={{ "--social-color": "#26A5E4" }}
                >
                  <span className={styles.socialIcon}>✈️</span>
                  تلگرام
                </a>
                <a
                  href={socialMedia.whatsapp}
                  className={styles.socialLink}
                  style={{ "--social-color": "#25D366" }}
                >
                  <span className={styles.socialIcon}>💬</span>
                  واتس‌اپ
                </a>
                <a
                  href={socialMedia.youtube}
                  className={styles.socialLink}
                  style={{ "--social-color": "#FF0000" }}
                >
                  <span className={styles.socialIcon}>▶️</span>
                  بله
                </a>
              </div>
            </div>

            <div className={styles.footerLinks}>
              <div className={styles.linkGroup}>
                <h4>دسترسی سریع</h4>
                <a href="/">خانه</a>
                <a href="/#howItWorks">مسیر درمان</a>
                <a href="/#theapyArea">خدمات تخصصی</a>
              </div>
              <div className={styles.linkGroup}>
                <h4>آموزشی</h4>
                <Link to="/workshops">کارگاه‌ها</Link>
                <Link to="/podcasts">پادکست‌ها</Link>
                {doctors.length > 0 && <a href="/#doctors">روان‌شناسان</a>}
              </div>
              <div className={styles.linkGroup}>
                <h4>ارتباط</h4>
                {socialMedia.phone && <a href={"tel:" + socialMedia.phone}>تماس با ما</a>}
                {socialMedia.email && <a href={"mailto:" + socialMedia.email}>ایمیل</a>}
                {clinics.length > 0 && <a href="/#clinics">کلینیک‌ها</a>}
              </div>
            </div>
          </div>

          {/* ===== بخش پایینی فوتر: کپی‌رایت ===== */}
          <div className={styles.footerBottom}>
            <div className={styles.bottomContent}>
              <p>
                © {new Date().getFullYear()} کلینیک روانشناسی. تمامی حقوق محفوظ
                است.
              </p>
              <p className={styles.developer}>
                طراحی و توسعه با <span>❤️</span> توسط تیم حرفه‌ای
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

Landing.propTypes = { page: PropTypes.oneOf(["home", "workshops", "podcasts"]), account: PropTypes.shape({ limited:PropTypes.bool, role: PropTypes.string, userId: PropTypes.number }) };
export default Landing;
