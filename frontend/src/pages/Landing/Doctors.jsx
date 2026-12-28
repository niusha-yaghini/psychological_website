import {useState} from "react";
import {Link} from "react-router-dom";
import PropTypes from "prop-types";
import {FiUsers,FiSearch,FiArrowLeft,FiStar,FiBriefcase} from "react-icons/fi";
import {number,mediaUrl,matches} from "./content";
import s from "./Library.module.css";

function DoctorCard({doctor,home}){
  const [failed,setFailed] = useState(false);
  const image = mediaUrl(doctor.image);
  const initials = doctor.fullName.trim().split(/\s+/).slice(-2).map(word=>word[0]).join(" ");
  return <article className={s.doctor}>
    <div className={s.intro}>
      <div className={s.portrait} aria-hidden="true">
        {image && !failed ? <img src={image} alt="" onError={()=>setFailed(true)}/> : initials}
      </div>
      <div><h3>{doctor.fullName}</h3><p>{doctor.specialty}</p></div>
    </div>
    <div className={s.meta}>
      {doctor.experienceYears>0 && <span><FiBriefcase/>{number(doctor.experienceYears)} سال تجربه</span>}
      {doctor.ratingCount>0 && <span><FiStar/>{number(doctor.averageRating)} از ۵ ({number(doctor.ratingCount)} امتیاز)</span>}
    </div>
    {doctor.bio && (home?<p className={s.shortBio}>{doctor.bio}</p>:
      <details><summary>دربارهٔ روان‌شناس</summary><p>{doctor.bio}</p></details>)}
    {doctor.pricePerHour>0 && <div className={s.cost}>هر جلسهٔ یک‌ساعته <strong>{number(doctor.pricePerHour)} <small>تومان</small></strong></div>}
  </article>;
}
DoctorCard.propTypes={doctor:PropTypes.object.isRequired,home:PropTypes.bool};

export default function Doctors({items,home}){
  const [query,setQuery]=useState("");
  const [order,setOrder]=useState("name");
  const visible=items.filter(d=>typeof d?.fullName==="string" && matches({title:d.fullName,tags:[d.specialty]},query));
  visible.sort((a,b)=>order==="experience"?b.experienceYears-a.experienceYears:
    order==="price"?(a.pricePerHour||Infinity)-(b.pricePerHour||Infinity):a.fullName.localeCompare(b.fullName,"fa"));
  return <section id="doctors" className={home?s.strip:s.page}>
    <div className={s.wrap}>
      {home ? <div className={s.heading}>
        <h2>روان‌شناسان <em>روان‌کوک</em></h2>
        <Link to="/doctors">دیدن همه <FiArrowLeft/></Link>
      </div> : <>
        <div className={s.doctorIntro}>
          <h1>روان‌شناسان روان‌کوک</h1>
          <p>با تخصص و تجربهٔ روان‌شناسان آشنا شوید.</p>
        </div>
        <div className={s.tools}>
          <label className={s.search}><FiSearch/><input type="search" aria-label="جست‌وجوی روان‌شناس"
            placeholder="نام یا تخصص روان‌شناس" value={query} onChange={e=>setQuery(e.target.value)} /></label>
          <select value={order} aria-label="مرتب‌سازی روان‌شناسان" onChange={e=>setOrder(e.target.value)}>
            <option value="name">به ترتیب نام</option>
            <option value="experience">بیشترین تجربه</option>
            <option value="price">کمترین هزینه</option>
          </select>
        </div>
      </>}
      {visible.length ? <div className={s.grid}>
        {(home?visible.slice(0,3):visible).map(doctor=><DoctorCard key={doctor.id} doctor={doctor} home={home}/>)}
      </div> : <div className={s.noDoctors} role="status">
        <FiUsers/>
        {query ? <>نتیجه‌ای برای این جست‌وجو پیدا نشد. <button onClick={()=>setQuery("")}>پاک کردن جست‌وجو</button></>
          : "در حال حاضر پروفایلی برای نمایش عمومی وجود ندارد."}
      </div>}
    </div>
  </section>;
}
Doctors.propTypes={home:PropTypes.bool,items:PropTypes.array.isRequired};
