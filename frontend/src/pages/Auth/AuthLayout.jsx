import PropTypes from "prop-types";
import { Link, useLocation } from "react-router-dom";
import { doctorQuery, doctorReturn } from "../Landing/doctorPaths";
import { FiArrowLeft } from "react-icons/fi";
import s from "./AuthLayout.module.css";

function AuthLayout({ children, questionnaire = false }) {
  const profile = doctorReturn(useLocation().search);
  return (
    <main className={s.layout} lang="fa" dir="rtl" data-questions={questionnaire}>
      <div className={s.room} aria-hidden="true">
        <span className={s.scene}/>
        <svg className={s.edge} viewBox="0 0 120 800" preserveAspectRatio="none">
          <path fill="currentColor" d="M65 0C180 286 -85 524 51 800H120V0Z"/>
          <path className={s.thread} d="M26 -8C174 241 -57 560 90 808"/>
        </svg>
        <svg className={s.mobileEdge} viewBox="0 0 400 44" preserveAspectRatio="none">
          <path fill="currentColor" d="M0 10Q108 50 245 20T400 12V44H0Z"/>
          <path className={s.thread} d="M0 23Q86 44 206 17T400 24"/>
        </svg>
      </div>
      <div className={s.panel}>
        <div className={s.content}>
          {profile && <Link className={s.profile} to={profile}>بازگشت به پروفایل و زمان‌های آزاد</Link>}
          {children}
        </div>
      </div>
    </main>
  );
}
AuthLayout.propTypes = {
  children: PropTypes.node.isRequired,
  questionnaire: PropTypes.bool,
};

export function AuthLandscape() {
  return (
    <svg className={s.landscape} viewBox="0 0 126 64" fill="none" aria-hidden="true">
      <circle cx="69" cy="32" r="19" fill="#efc17c"/>
      <path d="M1 44Q28 20 60 37Q96 57 124 47Q64 70 1 44" fill="#bdcdb2"/>
      <path d="M19 51Q37 52 65 38Q93 24 123 45Q98 42 78 53Q49 62 19 51" fill="#6d9b81"/>
      <path d="M3 48Q37 32 70 49Q92 60 119 50Q87 69 41 54Q23 47 3 48" fill="#20634c"/>
      <g strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7">
        <path stroke="#ba8742" d="M69 7V2m13 8 3-5M56 10l-3-5M91 19l5-3M46 19l-4-2"/>
        <path stroke="#31604d" d="M12 21q6-1 9 3 2-6 9-7m0-7q4-1 6 2 2-4 6-5"/>
      </g>
    </svg>
  );
}

export function AuthHeading({ children, description }) {
  return (
    <div className={s.heading}>
      <AuthLandscape />
      <h1>{children}</h1>
      <p>{description}</p>
    </div>
  );
}
AuthHeading.propTypes = {children: PropTypes.node.isRequired, description: PropTypes.node.isRequired};

export function AccountLinks({ signup = false }) {
  const query = doctorQuery(useLocation());
  return (
    <div className={s.links}>
      <span>
        {signup ? "حساب کاربری دارید؟" : "هنوز حساب ندارید؟"}{" "}
        <Link to={(signup ? "/login" : "/signup") + query}>{signup ? "وارد شوید" : "ثبت‌نام کنید"}</Link>
      </span>
      {signup && !(import.meta.env.DEV && import.meta.env.VITE_DEMO === "true") && (
        <Link to="/professional">ثبت‌نام روان‌شناس <FiArrowLeft aria-hidden="true"/></Link>
      )}
    </div>
  );
}
AccountLinks.propTypes = {signup: PropTypes.bool};

export default AuthLayout;
