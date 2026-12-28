import {Link} from "react-router-dom";
import PropTypes from "prop-types";
import {FiSearch,FiChevronLeft,FiArrowLeft,FiHeadphones,FiUsers} from "react-icons/fi";
import s from "./Library.module.css";

export default function LibraryHeader({home,kind,query,onSearch,detail}){
  const workshops=kind==="workshops";
  const label=workshops?"کارگاه‌ها":"پادکست‌ها";
  const path="/"+kind;
  if(home) return <div className={s.heading}>
    <h2>{workshops?"کارگاه‌های":"پادکست‌های"} <em>{workshops?"تخصصی":"روان‌کوک"}</em></h2>
    <Link to={path}>دیدن همه <FiArrowLeft/></Link>
  </div>;
  const crumbs=<nav className={s.crumbs} aria-label="مسیر صفحه">
    <Link to="/">خانه</Link><FiChevronLeft/>
    {detail?<><Link to={path}>{label}</Link><FiChevronLeft/><span>{detail}</span></>:label}
  </nav>;
  if(detail) return crumbs;
  return <header className={workshops?s.courseHero:s.radioHero}>
    <div className={s.scene}>
      <img alt="" src={workshops?"/images/Landing_Background/group-session.webp":"/images/Landing_Background/listening.webp"} />
    </div>
    <div className={s.lead}>
      <span className={s.kicker}>{workshops?<><FiUsers/> یادگیری در کنار هم</>:<><FiHeadphones/> فرصتی برای مکث</>}</span>
      <h1>{workshops?"کارگاه‌های":"پادکست‌های"} <em>روان‌کوک</em></h1>
      <p>{workshops?"با هم گفت‌وگو می‌کنیم و مهارت‌های تازه را برای زندگی روزمره تمرین می‌کنیم.":"روایت‌هایی از دنیای درون ما، از احساساتی که تجربه می‌کنیم و رابطه‌هایی که می‌سازیم."}</p>
      <label className={s.search}>
        <FiSearch/>
        <input value={query} onChange={e=>onSearch(e.target.value)} placeholder={workshops?"جست‌وجوی کارگاه…":"جست‌وجوی قسمت…"}
          aria-label={workshops?"جست‌وجوی کارگاه یا موضوع":"جست‌وجوی قسمت"} type="search" />
      </label>
    </div>
  </header>;
}
LibraryHeader.propTypes={home:PropTypes.bool,kind:PropTypes.string.isRequired,query:PropTypes.string,onSearch:PropTypes.func,detail:PropTypes.string};
