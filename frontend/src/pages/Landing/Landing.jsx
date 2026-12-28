import {FiArrowLeft, FiCalendar, FiChevronDown, FiClock, FiHeadphones, FiPlay, FiShare2, FiMessageCircle, FiCompass, FiCheckCircle, FiEdit3} from "react-icons/fi";
import { useState, useEffect } from "react";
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

function Landing({ account }) {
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
    if (!loading && window.location.hash === "#workshops") document.getElementById("workshops")?.scrollIntoView();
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

  const { workshops, podcasts, socialMedia } = data;
  const doctors = Array.isArray(data.doctors) ? data.doctors : [];
  const clinics = Array.isArray(data.clinics) ? data.clinics : [];
  const visibleWorkshops = workshops.filter((workshop) =>
    activeTab === "upcoming" ? workshop.isUpcoming : !workshop.isUpcoming,
  );
  const latestPodcast = podcasts.find(p => p.isLatest) ?? podcasts[0];
  const otherPodcasts = podcasts.filter(p => p.id !== latestPodcast?.id);
  const play = podcast => {
    setPlaying(null);
    setFeedback("");
    if (!/^(?:\/(?!\/)|https:\/\/)/.test(podcast.audioUrl ?? "")) {
      setFeedback("فایل این قسمت در دسترس نیست.");
      document.getElementById("podcasts")?.scrollIntoView();
      return;
    }
    setPlaying({...podcast, playId: performance.now()});
    requestAnimationFrame(() => document.getElementById("episode-player")?.scrollIntoView({block:"nearest"}));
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

  const steps = [
    [FiEdit3, "ثبت‌نام", "حساب بسازید و اگر مایل بودید، به چند سؤال کوتاه پاسخ دهید."],
    [FiCompass, "انتخاب روان‌شناس", "تخصص و زمان‌های آزاد روان‌شناسان را بررسی و نوبت خود را انتخاب کنید."],
    [FiMessageCircle, "جلسهٔ مشاوره", "از دغدغه‌هایتان بگویید و با روان‌شناس دربارهٔ هدف جلسات تصمیم بگیرید."],
    [FiCheckCircle, "پیگیری روند درمان", "تمرین‌ها و نوبت‌های بعدی را در پنل شخصی‌تان دنبال کنید."],
  ];
  const services = [
    [individual_therapy,"درمان فردی","برای شناخت بهتر احساسات، کنار آمدن با اضطراب و تغییر الگوهایی که در زندگی تکرار می‌شوند.",["اضطراب","عزت‌نفس","سوگ"]],
    [couple_therapy,"زوج‌درمانی","برای شنیدن نیازهای یکدیگر، گفت‌وگو دربارهٔ اختلاف‌ها و بازسازی اعتماد در رابطه.",["ارتباط","حل تعارض","صمیمیت"]],
    [teenage_therapy,"درمان نوجوانان","برای صحبت دربارهٔ تغییرات دوران بلوغ، فشارهای مدرسه و رابطه با خانواده و همسالان.",["هویت","خانواده","دوستی"]],
  ];
  return (
    <div className={styles.landing} dir="rtl" lang="fa">
      {/* ======== HEADER ======== */}
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.logo}>
            <img src={logo} alt="روان‌کوک" className={styles.logoImage} />
          </div>
          <nav id="site-menu" className={styles.nav} data-open={menu} onClick={() => setMenu(false)}>
            <a href="#">خانه</a>
            <a href="#howItWorks">مسیر درمان</a>
            <a href="#theapyArea">خدمات</a>
            <a href="#workshops">کارگاه‌ها</a>
            <a href="#podcasts">پادکست‌ها</a>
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

      <main>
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

      <section id="howItWorks" className={styles.howItWorks}>
        <div className={styles.container}>
          <h2>مسیر <span>درمان</span></h2>
          <ol className={styles.steps}>{steps.map(([Icon,title,body],i)=>
            <li key={title}><div className={styles.stepIcon}><Icon/><small>{(i+1).toLocaleString("fa-IR")}</small></div>
              <h3>{title}</h3><p>{body}</p></li>)}</ol>
        </div>
      </section>
      <section id="theapyArea" className={styles.services}>
        <div className={styles.container}>
          <h2>حوزه‌های <span>تخصصی</span></h2>
          <div className={styles.workshopGrid}>{services.map(([src,title,description,tags])=>
            <article className={styles.service} key={title}>
              <img src={src} alt="" loading="lazy"/><h3>{title}</h3><p>{description}</p>
              <div className={styles.workshopTags}>{tags.map(tag=><span key={tag}>{tag}</span>)}</div>
            </article>)}</div>
          <div className={styles.invite}>
            <div><h3>از کجا شروع کنم؟</h3><p>اگر هنوز نمی‌دانید کدام مسیر مناسب شماست، در جلسهٔ اول با روان‌شناس دربارهٔ نیازها و انتظاراتتان صحبت کنید.</p></div>
            <Link to={account?"/login":"/signup"}>{account?"پنل کاربری":"ساخت حساب"} <FiArrowLeft/></Link>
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
      <section id="workshops" className={styles.workshops}>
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
                aria-pressed={activeTab==="upcoming"} onClick={() => setActiveTab("upcoming")}
              >
                کارگاه‌های پیش‌رو
              </button>
              <button
                className={`${styles.tabBtn} ${
                  activeTab === "past" ? styles.active : ""
                }`}
                aria-pressed={activeTab==="past"} onClick={() => setActiveTab("past")}
              >
                کارگاه‌های گذشته
              </button>
            </div>
          </div>

          <div className={styles.workshopGrid}>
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
                          loading="lazy" alt=""
                          className={styles.workshopImageCustom}
                          onError={() => handleImageError(workshop.id)}
                        />
                      ) : (
                        <div className={styles.imagePlaceholder}><FiCalendar/></div>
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
                      <span><FiCalendar/> <bdi>{formatPersianDate(workshop.date)}</bdi></span>
                      <span><FiClock/> {workshop.time || "زمان اعلام نشده"}</span>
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
                        {workshop.isUpcoming?"اطلاعات ثبت‌نام":expanded===workshop.id?"بستن سرفصل‌ها":"مشاهده سرفصل‌ها"} <FiChevronDown/>
                      </button>
                      {workshop.isUpcoming && <small>{workshop.price?workshop.price.toLocaleString("fa-IR")+" تومان":"رایگان"} {workshop.capacity && " · ظرفیت "+workshop.capacity.toLocaleString("fa-IR")+" نفر"}</small>}
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      <section id="podcasts" className={styles.podcasts}>
        <div className={styles.container}>
          <h2>پادکست‌های <span>روان‌کوک</span></h2>
          {feedback && <p role="status">{feedback}</p>}
          {!latestPodcast ? <p>هنوز پادکستی منتشر نشده است.</p> : <>
            <div className={styles.feature}>
              <div className={styles.disc}><FiHeadphones/></div>
              <div className={styles.info}>
                <small>تازه‌ترین قسمت · {formatPersianDate(latestPodcast.date)}</small>
                <h3>{latestPodcast.title}</h3><p>{latestPodcast.description}</p>
                <div className={styles.controls}>
                  <button className={styles.primary} onClick={()=>play(latestPodcast)} aria-label="پخش پادکست"><FiPlay/> پخش <bdi>{latestPodcast.duration}</bdi></button>
                  <button onClick={share} aria-label="اشتراک‌گذاری پادکست"><FiShare2/></button>
                </div>
              </div>
            </div>
            {playing && <div id="episode-player" className={styles.player}><strong>{playing.title}</strong>
              <audio key={playing.playId} controls autoPlay aria-label={playing.title} src={playing.audioUrl}
                onError={()=>{setPlaying(null);setFeedback("فایل این قسمت در دسترس نیست.");}}/></div>}
            {otherPodcasts.map(podcast=><article key={podcast.id} className={styles.episode}>
              <div><h3>{podcast.title}</h3><small>{formatPersianDate(podcast.date)} · <bdi>{podcast.duration}</bdi></small></div>
              <button onClick={()=>play(podcast)} aria-label={"شنیدن "+podcast.title}><FiPlay/> شنیدن</button>
            </article>)}
          </>}
        </div>
      </section>
      {clinics.length > 0 && (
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
      </main>
      <footer className={styles.footer}>
        <div className={styles.container}>
          <div><img src={logo} width="122" alt="روان‌کوک"/><p>کلینیک آنلاین روان‌شناسی</p>
            {Object.entries({instagram:"اینستاگرام",telegram:"تلگرام",whatsapp:"واتس‌اپ",youtube:"یوتیوب"}).map(([key,label])=>socialMedia[key]&&<a key={key} href={socialMedia[key]}>{label}</a>)}
          </div>
            <div className={styles.footerLinks}>
              <div className={styles.linkGroup}>
                <h4>دسترسی سریع</h4>
                <a href="#">خانه</a>
                <a href="#howItWorks">مسیر درمان</a>
                <a href="#theapyArea">خدمات تخصصی</a>
              </div>
              <div className={styles.linkGroup}>
                <h4>آموزشی</h4>
                <a href="#workshops">کارگاه‌ها</a>
                <a href="#podcasts">پادکست‌ها</a>
                {doctors.length>0&&<a href="#doctors">روان‌شناسان</a>}
              </div>
              <div className={styles.linkGroup}>
                <h4>ارتباط</h4>
                <Link to="/professional">ثبت‌نام روان‌شناس</Link>
                {socialMedia.phone && <a href={"tel:" + socialMedia.phone}>تماس با ما</a>}
                {socialMedia.email && <a href={"mailto:" + socialMedia.email}>ایمیل</a>}
                {clinics.length > 0 && <a href="#clinics">کلینیک‌ها</a>}
              </div>
            </div>
          <small>© {new Date().getFullYear().toLocaleString("fa-IR",{useGrouping:false})} روان‌کوک</small>
        </div>
      </footer>
    </div>
  );
}

Landing.propTypes = { account: PropTypes.shape({ limited:PropTypes.bool, role: PropTypes.string, userId: PropTypes.number }) };
export default Landing;
