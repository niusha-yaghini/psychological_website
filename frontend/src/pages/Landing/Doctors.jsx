import {useDirectory} from "./useDirectory";
import {useContext, useState} from "react";
import { DirectoryContext } from "./DirectoryContext";
import Link from "./DesignLink";
import PropTypes from "prop-types";
import {FiUsers,FiSearch,FiHeart,FiArrowLeft,FiStar,FiBriefcase,FiX} from "react-icons/fi";
import {number,mediaUrl} from "./content";
import PageArtwork from "./PageArtwork";
import s from "./Library.module.css";
import profile from "./DoctorProfile.module.css";
import { doctorPath } from "./doctorPaths";

function DoctorCard({doctor,home}){
  const [failed,setFailed] = useState(false);
  const image = mediaUrl(doctor.image);
  const initials = doctor.fullName.trim().split(/\s+/).slice(-2).map(word=>word[0]).join(" ");
  return <article id={"doctor-" + doctor.id} className={s.doctor}>
    <div className={s.intro}>
      <div className={s.portrait} aria-hidden="true">
        {image && !failed ? <img src={image} alt="" onError={()=>setFailed(true)}/> : initials}
      </div>
      <div><h3>{doctor.fullName}</h3><p>{doctor.specialty}</p></div>
    </div>
    <div className={s.meta}>
      {doctor.experienceYears>0 && <span><FiBriefcase/>{number(doctor.experienceYears)} سال تجربه</span>}
      {image?.startsWith("/images/preview/") && <span>پروفایل آزمایشی</span>}
      {doctor.ratingCount>0 && <span><FiStar/>{number(Math.round(doctor.averageRating * 10) / 10)} از ۵ ({number(doctor.ratingCount)} امتیاز)</span>}
    </div>
    {doctor.bio && <p className={s.shortBio}>{doctor.bio}</p>}
    {doctor.pricePerHour>0 && <div className={s.cost}>جلسهٔ ۶۰ دقیقه‌ای <strong>{number(doctor.pricePerHour)} <small>تومان</small></strong></div>}
    <Link className={profile.cardLink} to={doctorPath(doctor.id)} state={{channel:"DIRECTORY"}}
      aria-label={"پروفایل و نوبت‌های " + doctor.fullName}>{home ? "مشاهدهٔ پروفایل و نوبت‌ها" : "دیدن پروفایل و وقت‌های آزاد"} <FiArrowLeft aria-hidden="true"/></Link>
  </article>;
}
DoctorCard.propTypes={doctor:PropTypes.object.isRequired,home:PropTypes.bool};

export default function Doctors({items,home,area,onClear}){
  const [filters, update] = useContext(DirectoryContext);
  const { query, order, specialty } = home ? { query: "", order: "name", specialty: "" } : filters;
  const setQuery = value => update(prev => ({ ...prev, query: value }));
  const setOrder = value => update(prev => ({ ...prev, order: value }));
  const setSpecialty = value => update(prev => ({ ...prev, specialty: value }));
  const directory=useDirectory(home,{query,specialty,order});
    const specialties=directory.specialties??[];
    const visible=home?items.filter(d=>!area||d.specialty===area.title):directory.doctors??[];
    return <section id="doctors" className={home?s.strip:s.page}>
    <div className={s.wrap}>
      {home ? (
        <div className={s.heading}>
          <h2 aria-live="polite">{area ? area.title : <>روان‌شناسان <em>روان‌کوک</em></>}</h2>
          {area ? <button className={s.clearArea} onClick={onClear}><FiX />حذف فیلتر</button>
            : <Link to="/doctors">دیدن همه <FiArrowLeft/></Link>}
        </div>
      ) : <>
        <header className={s.directoryHero}>
          <div className={s.scene}>
            <PageArtwork section="doctors" />
          </div>
          <div className={s.lead}>
            <span className={s.kicker}><FiHeart/> همراه شما در مسیر درمان</span>
            <h1>روان‌شناسان <em>روان‌کوک</em></h1>
            <p>با رویکرد و تجربهٔ هر روان‌شناس آشنا شوید و کسی را پیدا کنید که با نیاز شما هم‌خوانی دارد.</p>
            <label className={s.search}><FiSearch/><input type="search" aria-label="جست‌وجوی روان‌شناس"
              placeholder="جست‌وجوی نام یا تخصص" value={query} maxLength={75} onChange={e=>setQuery(e.target.value)} /></label>
          </div>
        </header>
        <div className={s.tools}>
          <h2 aria-live="polite">روان‌شناسان <span className={s.count}>({number(directory.total??visible.length)})</span></h2>
          <div className={s.filters}>
          <select value={specialty} aria-label="حوزهٔ تخصصی" onChange={e=>setSpecialty(e.target.value)}>
            <option value="">همهٔ تخصص‌ها</option>
            {specialties.map(value=><option key={value}>{value}</option>)}
          </select>
          <select value={order} aria-label="مرتب‌سازی روان‌شناسان" onChange={e=>setOrder(e.target.value)}>
            <option value="name">به ترتیب نام</option>
            <option value="experience">بیشترین تجربه</option>
            <option value="price">کمترین هزینه</option>
          </select>
          </div>
        </div>
      </>}
      <div className={s.results} data-single={area && visible.length === 1}>
        {area && <div className={s.areaInfo}>
          <p>{area.description}</p>
          <div className={s.tags}>{area.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
          <Link to="/doctors">همهٔ روان‌شناسان <FiArrowLeft /></Link>
        </div>}
        {directory.loading?<p role="status">در حال جست‌وجو…</p>:directory.error?
            <p role="alert">فهرست دریافت نشد. <button onClick={directory.again}>تلاش دوباره</button></p>:
            visible.length ? <div className={s.grid}>
          {(home ? visible.slice(0,3) : visible).map(doctor =>
            <DoctorCard key={doctor.id} doctor={doctor} home={home}/>
          )}
        </div> : <div className={s.noDoctors} role="status">
          <FiUsers/>
          {area ? "در حال حاضر روان‌شناسی در این حوزه برای نمایش وجود ندارد." : query || specialty
            ? <>نتیجه‌ای برای این جست‌وجو پیدا نشد. <button onClick={()=>{setQuery("");setSpecialty("")}}>پاک کردن جست‌وجو</button></>
            : "در حال حاضر پروفایلی برای نمایش عمومی وجود ندارد."}
        </div>}
      {!home&&directory.total>directory.size&&<nav aria-label="صفحه‌های متخصصان" className={profile.pager}>
            <button disabled={directory.page===1||directory.loading} onClick={()=>directory.move(directory.page-1)}>قبلی</button>
            <span aria-live="polite">{number(directory.page)} از {number(Math.ceil(directory.total/directory.size))}</span>
            <button disabled={directory.page*directory.size>=directory.total||directory.loading} onClick={()=>directory.move(directory.page+1)}>بعدی</button>
          </nav>}
        </div>
    </div>
  </section>;
}
Doctors.propTypes={area:PropTypes.object,onClear:PropTypes.func,home:PropTypes.bool,items:PropTypes.array.isRequired};
