import { useState, useEffect, useRef } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import styles from "./Landing.module.css";
import logo from "../../../public/images/logo/logo2.png";
import { dashboardPath } from "./content";

export default function PublicHeader({page,account}) {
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

  return (
    <div className={styles.headerSlot} dir="rtl" lang="fa">
      <header className={styles.header} data-compact={compact} onKeyDown={e=>{
        if (e.key === "Escape" && menu) { setMenu(false); toggle.current?.focus(); }
      }}>
        <div className={styles.container}>
          <Link to="/" className={styles.logo} onClick={() => window.scrollTo(0,0)}>
            <img src={logo} alt="روان‌کوک" className={styles.logoImage} />
          </Link>
          <nav id="site-menu" className={styles.nav} data-open={menu} onClick={() => setMenu(false)}>
            <Link aria-current={page === "home" ? "page" : undefined} to="/">خانه</Link>
            <Link aria-current={page === "doctors" ? "page" : undefined} to="/doctors">روان‌شناسان</Link>
            <Link aria-current={page === "workshops" ? "page" : undefined} to="/workshops">کارگاه‌ها</Link>
            <Link aria-current={page === "podcasts" ? "page" : undefined} to="/podcasts">پادکست‌ها</Link>
          </nav>
          <div className={styles.auth}>
            {account ? <Link to={dashboard} className={styles.btnlogin}>پنل کاربری</Link> : <>
            <Link to="/login" className={styles.btnlogin}>
              ورود
            </Link>
            <Link to="/signup" className={styles.btnlogin}>
              ثبت‌نام
            </Link>
            </>}
          </div>
          <button className={styles.menuToggle} aria-label="فهرست" aria-expanded={menu} aria-controls="site-menu"
            onClick={() => setMenu(!menu)} ref={toggle}>{menu ? <FiX /> : <FiMenu />}</button>
        </div>
      </header>
    </div>
  );
}
PublicHeader.propTypes = {page:PropTypes.string, account:PropTypes.shape({limited:PropTypes.bool,role:PropTypes.string})};
