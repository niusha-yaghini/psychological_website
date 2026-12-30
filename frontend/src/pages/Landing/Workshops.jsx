import {useState} from "react";
import PropTypes from "prop-types";
import {useParams} from "react-router-dom";
import Link from "./DesignLink";
import {FiArrowLeft,FiChevronLeft,FiChevronRight,FiCalendar,FiClock,FiMapPin,FiList,FiBookOpen,FiUsers} from "react-icons/fi";
import Comments from "./Comments";
import Registration from "./Registration";
import LibraryHeader from "./LibraryHeader";
import {matches,number,date,mediaUrl} from "./content";
import { useDesign } from "./design";
import useRail from "./useRail";
import s from "./Library.module.css";

function Photo({item}){
  const [failed,setFailed]=useState(false);
  const url=mediaUrl(item.image);
  return <div className={s.photo}>{url && !failed ?
    <img src={url} alt="" onError={()=>setFailed(true)}/> : <FiBookOpen/>}</div>;
}
Photo.propTypes={item:PropTypes.object.isRequired};

function meta(item){
  return <div className={s.meta}>
    <span><FiCalendar/>{date(item.date)}</span>
    {item.time && <span><FiClock/><bdi>{item.time}</bdi></span>}
  </div>;
}
function tags(item){
  return <div className={s.tags}>{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div>;
}
function price(item){
  return <strong>{item.price===0?"رایگان":item.price==null?"":<>{number(item.price)} <small>تومان</small></>}</strong>;
}
function summary(item) {
  const text = (item.description?.trim() || "").replace(/\s+و\s*(?:\.{3}|…)$/, ".");
  const topics = Array.isArray(item.syllabus) ? item.syllabus.filter(t => typeof t === "string") : [];
  if (text.length >= 115 || !topics.length) return text;
  const list = new Intl.ListFormat("fa", {type:"conjunction"}).format(topics.slice(0,3));
  return [text, "در این کارگاه به " + list + " می‌پردازیم."].filter(Boolean).join(" ");
}

function Cards({items,slider,version}){
  const {rail,move,edges}=useRail();
  const cards = <div className={slider?s.belt:s.grid}>
      {items.map(item=><article key={item.id} className={s.card}>
        <div className={s.intro}>
          <Photo item={item}/>
          <div><h3><Link to={"/workshops/"+item.id}>{item.title}</Link></h3>{meta(item)}</div>
        </div>
        <p>{summary(item)}</p>
        {tags(item)}
        <div className={s.cardBottom}>
          <Link to={"/workshops/"+item.id}>{item.isUpcoming?"اطلاعات ثبت‌نام":"مشاهده سرفصل‌ها"} <FiArrowLeft/></Link>
          {price(item)}
        </div>
      </article>)}
    </div>;
  if (!slider) return cards;
  if (items.length === 1 && version !== "01") return (
    <div className={s.featuredWorkshop}>
      {cards}
      {version === "02" && <img src="/images/Landing_Background/group-session.webp" loading="lazy" alt="" />}
    </div>
  );
  return <div className={s.slider}>
    <div className={s.track} ref={rail}>{cards}</div>
    {!edges.start && <button className={s.prev} aria-label="کارگاه قبلی" onClick={()=>move(-1)}><FiChevronRight/></button>}
    {!edges.end && <button className={s.next} aria-label="کارگاه بعدی" onClick={()=>move(1)}><FiChevronLeft/></button>}
  </div>;
}
Cards.propTypes={version:PropTypes.string.isRequired,items:PropTypes.array.isRequired,slider:PropTypes.bool};

function Details({item,account,phone}){
  const userId=account?.limited?undefined:account?.userId;
  const topics=Array.isArray(item.syllabus)?item.syllabus.filter(t=>typeof t==="string"):[];
  return <>
    <LibraryHeader kind="workshops" detail={item.title}/>
    <div className={s.columns}>
      <div>
        <article className={s.panel}>
          <div className={s.intro}><Photo item={item}/><div><h1>{item.title}</h1>{meta(item)}</div></div>
          {tags(item)}
          <h2>دربارهٔ کارگاه</h2>
          <p>{item.description || "هنوز توضیحی منتشر نشده است."}</p>
          <h2><FiList/> سرفصل‌های کارگاه</h2>
          {topics.length?<ol className={s.topics}>{topics.map((topic,i)=><li key={i}><span>{number(i+1)}</span>{topic}</li>)}</ol>:<p>سرفصل‌ها هنوز منتشر نشده‌اند.</p>}
        </article>
        <Comments key={userId || "guest"} id={item.id} userId={userId}/>
      </div>
      <aside className={s.panel}>
        <h2>{item.isUpcoming?"اطلاعات ثبت‌نام":"کارگاه گذشته"}</h2>
        {item.location && <p><FiMapPin/> {item.location}</p>}
        {item.capacity>0 && <p><FiUsers/> ظرفیت {number(item.capacity)} نفر</p>}
        <div className={s.cost}>هزینهٔ شرکت {price(item)}</div>
        <Registration workshop={item} account={account} phone={phone}/>
      </aside>
    </div>
  </>;
}
Details.propTypes={item:PropTypes.object.isRequired,account:PropTypes.object,phone:PropTypes.string};

export default function Workshops({home,items,account,phone}){
  const version = useDesign();
  const {id}=useParams();
  const [query,search]=useState("");
  const [tab,select]=useState(home ? items.some(w=>w.isUpcoming)?"future":"past" : "all");
  const [order,setOrder]=useState("recent");
  const visible=items.filter(w=>matches(w,query) && (tab==="all" || w.isUpcoming===(tab==="future")));
  if(!home) visible.sort((a,b)=>order==="cheap"?a.price-b.price:Date.parse(b.date)-Date.parse(a.date));
  const item=items.find(w=>String(w.id)===id);
  return <section id="workshops" className={home?s.strip:s.page}>
    <div className={s.wrap}>
      {id ? item?<Details item={item} account={account} phone={phone}/>:<p>کارگاه پیدا نشد. <Link to="/workshops">همهٔ کارگاه‌ها</Link></p> : <>
        <LibraryHeader kind="workshops" home={home} query={query} onSearch={search}/>
        <div className={s.tools}>
          <div className={s.tabs}>
            {!home && <button aria-pressed={tab==="all"} onClick={()=>select("all")}>همه</button>}
            <button aria-pressed={tab==="future"} onClick={()=>select("future")}>{home?"کارگاه‌های پیش‌رو":"پیش‌رو"}</button>
            <button aria-pressed={tab==="past"} onClick={()=>select("past")}>{home?"کارگاه‌های گذشته":"گذشته"}</button>
          </div>
          {!home && <select aria-label="مرتب‌سازی کارگاه‌ها" value={order} onChange={e=>setOrder(e.target.value)}>
            <option value="recent">جدیدترین</option><option value="cheap">کمترین هزینه</option>
          </select>}
        </div>
        {visible.length ? <Cards key={tab + version} version={version} items={visible} slider={home}/> :
          <p className={s.empty}>در این بخش کارگاهی پیدا نشد. {tab!=="past" && !query && <button onClick={()=>select("past")}>دیدن کارگاه‌های گذشته</button>}</p>}
      </>}
    </div>
  </section>;
}
Workshops.propTypes={home:PropTypes.bool,items:PropTypes.array.isRequired,account:PropTypes.object,phone:PropTypes.string};
