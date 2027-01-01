import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { designs, useDesign } from "./design";
import { FiMenu, FiX, FiChevronDown, FiLayers } from "react-icons/fi";
import Link from "./DesignLink";
import PropTypes from "prop-types";
import styles from "./Landing.module.css";
import logo from "../../../public/images/logo/logo2.png";
import { dashboardPath } from "./content";
import { useLocation } from "react-router-dom";
import { doctorQuery } from "./doctorPaths";

export default function PublicHeader({page,account}) {
  const query = doctorQuery(useLocation());
  const version = useDesign();
  const [params, setParams] = useSearchParams();
  const dashboard = dashboardPath(account);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const updateHeader = () => setCompact(window.scrollY > 36);
    if (!page) window.scrollTo({top:0,behavior:"instant"});
    updateHeader();
    window.addEventListener("scroll", updateHeader, {passive:true});
    return () => window.removeEventListener("scroll", updateHeader);
  }, [page]);

  const [menu, setMenu] = useState(false);
  const toggle = useRef(null);

  const header = useRef(null);

  function switchDesign(event) {
    setMenu(false);
    const next = new URLSearchParams(params);
    next.set("version", event.target.value);
    setParams(next);
  }

  useEffect(() => {
    if (!menu) return;
    const dismiss = event => {
      if (!header.current?.contains(event.target)) setMenu(false);
    };
    const desktop = window.matchMedia("(min-width: 901px)");
    const reset = () => setMenu(false);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    desktop.addEventListener("change", reset);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      desktop.removeEventListener("change", reset);
    };
  }, [menu]);

  return (
    <div ref={header} className={styles.headerSlot} dir="rtl" lang="fa">
      <header className={styles.header} data-compact={compact} onKeyDown={e=>{
        if (e.key === "Escape" && menu) { setMenu(false); toggle.current?.focus(); }
      }}>
        <div className={styles.container}>
          <Link to="/" className={styles.logo} onClick={() => { setMenu(false); window.scrollTo(0,0); }}>
            <img src={logo} alt="روان‌کوک" className={styles.logoImage} />
          </Link>
          <button className={styles.menuToggle} aria-label="فهرست" aria-expanded={menu} aria-controls="site-menu"
            onClick={() => setMenu(!menu)} ref={toggle}>{menu ? <FiX /> : <FiMenu />}</button>
          <nav id="site-menu" className={styles.nav} data-open={menu} onClick={() => setMenu(false)}>
            <Link aria-current={page === "home" ? "page" : undefined} to="/" onClick={() => window.scrollTo(0,0)}>خانه</Link>
            {page === "home" && version !== "01" && <a href="#theapyArea">خدمات</a>}
            <Link aria-current={page === "doctors" ? "page" : undefined} to="/doctors">روان‌شناسان</Link>
            {page === "home" && version !== "01" && <a href="#howItWorks">مسیر درمان</a>}
            <Link aria-current={page === "workshops" ? "page" : undefined} to="/workshops">کارگاه‌ها</Link>
            <Link aria-current={page === "podcasts" ? "page" : undefined} to="/podcasts">پادکست‌ها</Link>
            {import.meta.env.VITE_DEMO !== "true" && <Link aria-current={page === "plans" ? "page" : undefined} to="/plans">برای روان‌شناسان</Link>}
          </nav>
          <div className={styles.auth}>
            {page && <label className={styles.designPicker}>
              <FiLayers aria-hidden="true" />
              <span aria-hidden="true">طرح</span>
              <bdi dir="ltr" aria-hidden="true">{version}</bdi>
              <FiChevronDown aria-hidden="true" />
              <select aria-label="انتخاب طرح لندینگ" value={version} onChange={switchDesign}
                onFocus={() => setMenu(false)}>
                {Object.entries(designs).map(([id, title]) => (
                  <option value={id} key={id}>{id} — {title}</option>
                ))}
              </select>
            </label>}
            {account ? <Link to={dashboard} className={styles.btnlogin}>پنل کاربری</Link> : <>
            <Link to={"/login" + query} className={styles.btnlogin}>
              ورود
            </Link>
            <Link to={"/signup" + query} className={styles.btnlogin}>
              ثبت‌نام
            </Link>
            </>}
          </div>
        </div>
      </header>
    </div>
  );
}
PublicHeader.propTypes = {page:PropTypes.string, account:PropTypes.shape({limited:PropTypes.bool,role:PropTypes.string})};
