import { FiArrowUp, FiInstagram, FiYoutube, FiSend } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useState, useEffect } from "react";
import Home from "./Home";
import { previewHref, usePreviewVersion } from "./design";
import Doctors from "./Doctors";
import Workshops from "./Workshops";
import Podcasts from "./Podcasts";
import PropTypes from "prop-types";
import Link from "./DesignLink";
import styles from "./Landing.module.css";

import { getLandingData } from "../../services/landing.service";

import PublicHeader from "./PublicHeader";
import { dashboardPath } from "./content";

const networks = [
  ["instagram", "اینستاگرام", FiInstagram],
  ["telegram", "تلگرام", FiSend],
  ["whatsapp", "واتس‌اپ", FaWhatsapp],
  ["youtube", "یوتیوب", FiYoutube],
];

function Landing({ account, page = "home" }) {
  const preview = usePreviewVersion();
  const version = preview ?? "04";
  const homeUrl = previewHref("/", preview);
  const home = page === "home";
  const dashboard = dashboardPath(account);
  const isWorkshopPage = page === "workshops";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestAttempt, setRequestAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchLandingData = async () => {
      try {
        const landingData = await getLandingData(page);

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
  }, [requestAttempt,page]);

  useEffect(() => {
    if (loading) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [loading, version]);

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
    <div className={styles.landing} data-design={version}>
      {/* ======== HEADER ======== */}
      <PublicHeader page={page} account={account} />
      {data.failed?.length>0&&<p role="alert" className={styles.announcement}>
          بخشی از اطلاعات دریافت نشد. <button onClick={()=>setRequestAttempt(n=>n+1)}>تلاش دوباره</button>
        </p>}
        {data.announcements?.map(item=><p className={styles.announcement} key={item.id}>{item.message}</p>)}

      {home && <Home key={version} account={account} doctors={doctors} />}
      {page === "doctors" && <Doctors items={doctors} />}
      {(home || isWorkshopPage) && <Workshops items={workshops} home={home} account={account} phone={socialMedia.phone} />}
      {(home || page === "podcasts") && <Podcasts items={data.podcasts} home={home} />}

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
              <Link to="/" className={styles.wordmark} aria-label="خانهٔ روان‌کوک">روان‌<b>کوک</b></Link>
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
                <a href={homeUrl}>خانه</a>
                <a href={homeUrl + "#howItWorks"}>مسیر درمان</a>
                <a href={homeUrl + "#theapyArea"}>خدمات تخصصی</a>
              </div>
              <div className={styles.linkGroup}>
                <h4>یادگیری</h4>
                <Link to="/workshops">کارگاه‌ها</Link>
                <Link to="/podcasts">پادکست‌ها</Link>
                <Link to="/doctors">روان‌شناسان</Link>
              </div>
              <div className={styles.linkGroup}>
                <h4>حساب کاربری</h4>
                {import.meta.env.VITE_DEMO !== "true" && <Link to="/plans">برای روان‌شناسان</Link>}
                {account ? <Link to={dashboard}>پنل کاربری</Link> : <>
                  <Link to="/login">ورود</Link><Link to="/signup">ثبت‌نام</Link>
                  {import.meta.env.VITE_DEMO !== "true" && <Link to="/professional">همکاری با روان‌کوک</Link>}
                </>}
              </div>
              {(socialMedia.phone || socialMedia.email || clinics.length > 0) && <div className={styles.linkGroup}>
                <h4>ارتباط</h4>
                {socialMedia.phone && <a href={"tel:" + socialMedia.phone}>تماس با ما</a>}
                {socialMedia.email && <a href={"mailto:" + socialMedia.email}>ایمیل</a>}
                {clinics.length > 0 && <a href={homeUrl + "#clinics"}>کلینیک‌ها</a>}
              </div>}
            </div>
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

Landing.propTypes = { page: PropTypes.oneOf(["home", "doctors", "workshops", "podcasts"]), account: PropTypes.shape({ limited:PropTypes.bool, role: PropTypes.string, userId: PropTypes.number }) };
export default Landing;
