import {Link} from "react-router-dom";
import PropTypes from "prop-types";
import {FiSearch,FiChevronLeft,FiArrowLeft} from "react-icons/fi";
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
  return detail ? crumbs : <div className={workshops?s.courseHero:s.radioHero}>
    {crumbs}
    <h1>{workshops?"کارگاه‌های روان‌کوک":"پادکست‌های روان‌کوک"}</h1>
    <p>{workshops?"مهارت‌های زندگی و ارتباط را با هم تمرین کنیم.":"کمی مکث، برای شنیدن از خودمان و رابطه‌هایمان."}</p>
    <label className={s.search}><FiSearch/><input value={query} onChange={e=>onSearch(e.target.value)}
      placeholder={workshops?"جست‌وجوی کارگاه یا موضوع…":"جست‌وجوی قسمت…"} aria-label="جست‌وجو در عنوان" type="search"/></label>
  </div>;
}
LibraryHeader.propTypes={home:PropTypes.bool,kind:PropTypes.string.isRequired,query:PropTypes.string,onSearch:PropTypes.func,detail:PropTypes.string};
