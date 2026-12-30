import {useState,useRef,useEffect} from "react";
import {useParams} from "react-router-dom";
import Link from "./DesignLink";
import PropTypes from "prop-types";
import {FiArrowLeft,FiHeadphones,FiPlay,FiPause,FiFileText,FiShare2,FiClock} from "react-icons/fi";
import {transcript} from "../../services/content.service";
import LibraryHeader from "./LibraryHeader";
import {matches,date,number,mediaUrl} from "./content";
import s from "./Library.module.css";

const stamp = sec => [Math.floor(sec/60),Math.floor(sec%60)].map(n=>String(n).padStart(2,"0")).join(":");

function Cover({item}){
  const [failed,setFailed]=useState(false);
  const url=mediaUrl(item.coverImage);
  return <div className={s.cover} data-rose={item.id%2===1} aria-hidden="true">
    {url && !failed?<img src={url} alt="" onError={()=>setFailed(true)}/>:
      <svg viewBox="0 0 240 240" fill="none">
        <circle cx="120" cy="110" r="74" fill="#fff8db" opacity=".88"/>
        {[84,96,108].map(r=><circle key={r} cx="120" cy="110" r={r} stroke="#fff" opacity=".46"/>)}
        <path d="M0 132Q45 109 112 154T240 113V240H0Z" fill="var(--hill1)"/>
        <path d="M0 186C60 209 149 104 240 135V240H0Z" fill="var(--hill2)"/>
        <path d="M0 151Q34 150 114 184T240 173V240H0Z" fill="var(--hill3)"/>
        <g stroke="var(--hill3)" strokeWidth="8" strokeLinecap="round">
          <path d="M77 111V98A43 43 0 0 1 163 98V111"/>
          <path strokeWidth="16" d="M80 105v18m80-18v18"/>
          {[10,26,43,19,33,15,7].map((h,i)=><path strokeWidth="4" key={i} d={"M"+(96+i*8)+" "+(109-h/2)+"v"+h}/>)}
        </g>
        <g fill="#fff2d9">{Array.from({length:19},(_,i)=><circle key={i} cx={66+i*6} cy={210} r={i===9?3:1.2}/>)}</g>
      </svg>}
  </div>;
}
Cover.propTypes={item:PropTypes.object.isRequired};

function Player({item,detail,autoStart}){
  const audio=useRef(null);
  const [playing,setPlaying]=useState(false);
  const [position,setPosition]=useState(0);
  const [duration,setDuration]=useState(0);
  const [speed,setSpeed]=useState(1);
  const [error,setError]=useState(mediaUrl(item.audioUrl)?"":"فایل این قسمت در دسترس نیست.");
  const [cues,setCues]=useState(null);
  const [attempt,retry]=useState(0);
  const [copied,setCopied]=useState("");
  const url=mediaUrl(item.audioUrl);
  const path="/podcasts/"+item.id;
  const current=Array.isArray(cues) ? cues.findLastIndex(c=>c.at<=position) : -1;
  useEffect(()=>{
    if (!detail) return;
    let alive=true;
    transcript(item.id).then(({data})=>{if(alive)setCues(data);}).catch(()=>{if(alive)setCues(false);});
    return ()=>{alive=false;};
  },[item.id,detail,attempt]);
  async function play(at){
    if(!url){setError("فایل این قسمت در دسترس نیست.");return;}
    const el=audio.current;
    if(at!==undefined) el.currentTime=at;
    try {await el.play();setError("");}
    catch(e){if(e.name!=="AbortError")setError("فایل این قسمت در دسترس نیست.");}
  }
  async function share(){
    try{
      const link=new URL(path,window.location.origin).href;
      if(navigator.share)await navigator.share({title:item.title,url:link});
      else {await navigator.clipboard.writeText(link);setCopied("پیوند کپی شد.");}
    }catch(e){if(e.name!=="AbortError")setCopied("کپی پیوند ممکن نشد.");}
  }
  return <>
    <article className={s.player} data-compact={!detail}>
      <Cover item={item}/>
      <div className={s.playBody}>
        <div className={s.meta}>
          <span><FiHeadphones/> {item.episodes!=null?"قسمت "+number(item.episodes):"پادکست"}</span>
          <span>{date(item.date)}</span>
          <button aria-label="اشتراک‌گذاری قسمت" onClick={share}><FiShare2/></button>
        </div>
        {detail?<h1>{item.title}</h1>:<h2><Link to={path}>{item.title}</Link></h2>}
        <p>{item.description}</p>
        <audio ref={audio} src={url} preload="metadata" autoPlay={autoStart}
          onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
          onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)}
          onDurationChange={e=>{if(Number.isFinite(e.currentTarget.duration))setDuration(e.currentTarget.duration);}}
          onError={()=>setError("فایل این قسمت در دسترس نیست.")}/>
        <div className={s.transport}>
          <button className={s.play} aria-label={playing?"توقف پادکست":"پخش پادکست"} onClick={()=>playing?audio.current.pause():play()}>
            {playing?<FiPause/>:<FiPlay/>}
          </button>
          <div className={s.time} dir="ltr">
            <input type="range" min="0" max={duration || 1} value={position} step=".01" disabled={!duration}
              aria-label="زمان پخش" aria-valuetext={stamp(position)} onChange={e=>{
                audio.current.currentTime=Number(e.target.value);setPosition(Number(e.target.value));}}/>
            <div><span>{stamp(position)}</span><span>{duration?stamp(duration):item.duration}</span></div>
          </div>
          <select dir="ltr" aria-label="سرعت پخش" value={speed} onChange={e=>{
            audio.current.playbackRate=Number(e.target.value);setSpeed(Number(e.target.value));}}>
            {[.75,1,1.25,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}
          </select>
        </div>
        {!detail && <Link className={s.read} to={path}>متن و زمان‌بندی قسمت <FiArrowLeft/></Link>}
        {(error || copied) && <p role="status">{error || copied}</p>}
      </div>
    </article>
    {detail && <section className={s.panel}>
      <h2><FiFileText/> متن و زمان‌بندی قسمت</h2>
      {cues===null?<p>دریافت متن…</p>:cues===false?<button onClick={()=>retry(attempt+1)}>دریافت دوبارهٔ متن</button>:
        !cues.length?<p>متن این قسمت هنوز منتشر نشده است.</p>:
        cues.map(({at,text},i)=><button key={i} className={s.cue} aria-current={i===current?"true":undefined}
          onClick={()=>play(at)}><bdi>{stamp(at)}</bdi>{text}</button>)}
    </section>}
  </>;
}
Player.propTypes={item:PropTypes.object.isRequired,detail:PropTypes.bool,autoStart:PropTypes.bool};

export default function Podcasts({items,home}){
  const {id}=useParams();
  const [query,search]=useState("");
  const [selected,select]=useState(null);
  const [oldest,sort]=useState(false);
  const visible=items.filter(item=>matches(item,query));
  if(oldest)visible.reverse();
  const current=id ? items.find(p=>String(p.id)===id) : visible.find(p=>p.id===selected) || visible[0];
  const rest=visible.filter(p=>p!==current);
  const top=useRef(null);
  if(id && !current) return <div className={s.empty}>این قسمت پیدا نشد. <Link to="/podcasts">همهٔ پادکست‌ها</Link></div>;
  return <section id="podcasts" className={home?s.strip:s.page}>
    <div className={s.wrap}>
      <LibraryHeader kind="podcasts" detail={id && current.title} home={home} query={query} onSearch={value=>{select(null);search(value);}}/>
      {!id && !home && <div className={s.tools}><h2>قسمت‌ها <small>({number(visible.length)})</small></h2>
        <select aria-label="ترتیب پادکست‌ها" value={oldest?"old":"new"} onChange={e=>{select(null);sort(e.target.value==="old");}}>
          <option value="new">جدیدترین</option><option value="old">قدیمی‌ترین</option>
        </select></div>}
      <div className={id?s.columns:undefined}>
        <div ref={top} className={s.anchor}>
          {current ? <Player key={current.id} item={current} detail={!!id} autoStart={selected===current.id}/> :
            <p className={s.empty}>قسمتی پیدا نشد.</p>}
        </div>
        {rest.length>0 && <aside className={s.queue}>
          {id && <h2>قسمت‌های دیگر</h2>}
          {(home?rest.slice(0,2):rest).map(p=><article key={p.id}>
            <Link to={"/podcasts/"+p.id}><Cover item={p}/><div><h3>{p.title}</h3>
              <div className={s.meta}><span><FiClock/>{p.duration}</span>{date(p.date)}</div>
            </div></Link>
            {!id && <button className={s.play} aria-label={"شنیدن "+p.title} onClick={()=>{
              select(p.id); top.current.scrollIntoView({block:"nearest"});
            }}><FiPlay/></button>}
          </article>)}
        </aside>}
      </div>
    </div>
  </section>;
}
Podcasts.propTypes={items:PropTypes.array.isRequired,home:PropTypes.bool};
